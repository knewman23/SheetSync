import { ipcMain, dialog, BrowserWindow } from 'electron';
import { parseFile } from './parser';
import * as db from './database';
import * as XLSX from 'xlsx';
import type { ColumnMapping, Field } from '../shared/types';
import { findDuplicates } from './duplicates';

export function registerIpcHandlers(): void {
  // --- File Operations ---

  ipcMain.handle('file:open', async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    if (!window) return null;

    const result = await dialog.showOpenDialog(window, {
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Spreadsheets', extensions: ['xlsx', 'xls', 'csv', 'tsv'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });

    if (result.canceled) return null;
    return result.filePaths;
  });

  ipcMain.handle('file:parse-preview', async (_event, filePath: string) => {
    return parseFile(filePath, 10);
  });

  // --- Import ---

  ipcMain.handle('import:execute', async (_event, args: {
    filePath: string;
    sheetIndex: number;
    mappings: ColumnMapping[];
  }) => {
    const { filePath, sheetIndex, mappings } = args;
    const sheets = parseFile(filePath);
    const sheet = sheets[sheetIndex];
    if (!sheet) throw new Error(`Sheet index ${sheetIndex} not found`);

    // Create or get fields for each mapping
    const fieldMap = new Map<string, Field>();
    const existingFields = await db.listFields();

    for (const mapping of mappings) {
      if (mapping.skip) continue;

      if (mapping.targetField) {
        fieldMap.set(mapping.sourceColumn, mapping.targetField);
      } else if (mapping.newFieldName && mapping.newFieldType) {
        const existing = existingFields.find((f) => f.name === mapping.newFieldName);
        if (existing) {
          fieldMap.set(mapping.sourceColumn, existing);
        } else {
          const field = await db.createField(mapping.newFieldName, mapping.newFieldType);
          fieldMap.set(mapping.sourceColumn, field);
        }
      }
    }

    // Create import record
    const filename = filePath.split('/').pop() || filePath;
    const importRecord = await db.createImport(filename);

    // Save field mappings
    for (const [sourceCol, field] of fieldMap) {
      await db.createFieldMapping(importRecord.id, sourceCol, field.id);
    }

    // Transform and insert rows
    const transformedRows = sheet.rows.map((row) => {
      const transformed: Record<string, unknown> = {};
      for (const [sourceCol, field] of fieldMap) {
        transformed[field.name] = row[sourceCol];
      }
      return transformed;
    });

    const count = await db.insertRecords(importRecord.id, transformedRows);
    await db.updateImportRowCount(importRecord.id, count);

    return { importId: importRecord.id, rowCount: count };
  });

  ipcMain.handle('import:list', async () => {
    return await db.listImports();
  });

  // --- Fields ---

  ipcMain.handle('fields:list', async () => {
    return await db.listFields();
  });

  ipcMain.handle('fields:create', async (_event, args: {
    name: string;
    type: Field['type'];
    format?: string;
  }) => {
    return await db.createField(args.name, args.type, args.format);
  });

  ipcMain.handle('fields:update', async (_event, args: {
    id: number;
    updates: Partial<Pick<Field, 'name' | 'type' | 'format'>>;
  }) => {
    return await db.updateField(args.id, args.updates);
  });

  ipcMain.handle('fields:delete', async (_event, id: number) => {
    await db.deleteField(id);
    return true;
  });

  // --- Records ---

  ipcMain.handle('records:query', async (_event, options) => {
    return await db.queryRecords(options);
  });

  ipcMain.handle('records:count', async () => {
    return await db.countRecords();
  });

  ipcMain.handle('records:add', async (_event, args: {
    importId: number;
    rowData: Record<string, unknown>;
  }) => {
    return await db.insertRecords(args.importId, [args.rowData]);
  });

  ipcMain.handle('records:update', async (_event, args: {
    id: number;
    rowData: Record<string, unknown>;
  }) => {
    await db.updateRecord(args.id, args.rowData);
    return true;
  });

  ipcMain.handle('records:delete', async (_event, id: number) => {
    await db.deleteRecord(id);
    return true;
  });

  // --- Duplicates ---

  ipcMain.handle('duplicates:check', async (_event, args: {
    rows: Record<string, unknown>[];
    keyFields: string[];
  }) => {
    return await findDuplicates(args.rows, args.keyFields);
  });

  // --- Export ---

  ipcMain.handle('export:execute', async (event, args: {
    format: 'xlsx' | 'csv';
    filters?: { field: string; operator: string; value: string | number }[];
  }) => {
    const window = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    if (!window) return null;

    const ext = args.format === 'csv' ? 'csv' : 'xlsx';
    const result = await dialog.showSaveDialog(window, {
      defaultPath: `sheetsync-export.${ext}`,
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });

    if (result.canceled || !result.filePath) return null;

    const { rows } = await db.queryRecords({
      limit: 999999,
      offset: 0,
      filters: args.filters,
    });

    const flatRows = rows.map((r: any) => r.row_data);
    const worksheet = XLSX.utils.json_to_sheet(flatRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Export');
    XLSX.writeFile(workbook, result.filePath);

    return result.filePath;
  });

  // --- Report Export ---

  ipcMain.handle('export:report', async (event, args: {
    format: 'xlsx' | 'xls' | 'csv' | 'tsv';
    rows: Record<string, unknown>[];
    columns: string[];
    sheetName?: string;
  }) => {
    const window = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    if (!window) return null;

    const extMap: Record<string, string> = { xlsx: 'xlsx', xls: 'xls', csv: 'csv', tsv: 'tsv' };
    const ext = extMap[args.format] || 'xlsx';
    const bookType = args.format === 'tsv' ? 'csv' : args.format === 'xls' ? 'biff8' : args.format;

    const result = await dialog.showSaveDialog(window, {
      defaultPath: `sheetsync-report.${ext}`,
      filters: [
        { name: 'Excel Workbook', extensions: ['xlsx'] },
        { name: 'Excel 97-2003', extensions: ['xls'] },
        { name: 'CSV', extensions: ['csv'] },
        { name: 'TSV', extensions: ['tsv'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });

    if (result.canceled || !result.filePath) return null;

    // Filter rows to only include selected columns
    const filteredRows = args.rows.map((row) => {
      const filtered: Record<string, unknown> = {};
      for (const col of args.columns) {
        filtered[col] = row[col];
      }
      return filtered;
    });

    const worksheet = XLSX.utils.json_to_sheet(filteredRows, { header: args.columns });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, args.sheetName || 'Report');

    // Detect format from actual file extension if user changed it in save dialog
    const actualExt = result.filePath.split('.').pop()?.toLowerCase();
    const actualBookType = actualExt === 'tsv' ? 'csv'
      : actualExt === 'xls' ? 'biff8'
      : actualExt === 'csv' ? 'csv'
      : 'xlsx';

    const writeOpts: any = { bookType: actualBookType as XLSX.BookType };
    if (actualExt === 'tsv') writeOpts.FS = '\t';

    XLSX.writeFile(workbook, result.filePath, writeOpts);
    return result.filePath;
  });
}
