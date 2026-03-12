import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // File operations
  openFiles: () => ipcRenderer.invoke('file:open'),
  parsePreview: (filePath: string) => ipcRenderer.invoke('file:parse-preview', filePath),

  // Import
  executeImport: (args: { filePath: string; sheetIndex: number; mappings: unknown[] }) =>
    ipcRenderer.invoke('import:execute', args),
  listImports: () => ipcRenderer.invoke('import:list'),

  // Fields
  listFields: () => ipcRenderer.invoke('fields:list'),
  createField: (args: { name: string; type: string; format?: string }) =>
    ipcRenderer.invoke('fields:create', args),
  updateField: (args: { id: number; updates: Record<string, unknown> }) =>
    ipcRenderer.invoke('fields:update', args),
  deleteField: (id: number) => ipcRenderer.invoke('fields:delete', id),

  // Records
  queryRecords: (options: Record<string, unknown>) =>
    ipcRenderer.invoke('records:query', options),
  countRecords: () => ipcRenderer.invoke('records:count'),
  addRecord: (args: { importId: number; rowData: Record<string, unknown> }) =>
    ipcRenderer.invoke('records:add', args),
  updateRecord: (args: { id: number; rowData: Record<string, unknown> }) =>
    ipcRenderer.invoke('records:update', args),
  deleteRecord: (id: number) => ipcRenderer.invoke('records:delete', id),

  // Duplicates
  checkDuplicates: (args: { rows: Record<string, unknown>[]; keyFields: string[] }) =>
    ipcRenderer.invoke('duplicates:check', args),

  // Export
  exportData: (args: { format: 'xlsx' | 'csv'; filters?: unknown[] }) =>
    ipcRenderer.invoke('export:execute', args),
  exportReport: (args: {
    format: 'xlsx' | 'xls' | 'csv' | 'tsv';
    rows: Record<string, unknown>[];
    columns: string[];
    sheetName?: string;
  }) => ipcRenderer.invoke('export:report', args),
};

contextBridge.exposeInMainWorld('api', api);

export type SheetSyncAPI = typeof api;
