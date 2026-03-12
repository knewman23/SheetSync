import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import * as XLSX from 'xlsx';
import {
  createImport,
  insertRecords,
  queryRecords,
  closeDb,
} from '../src/main/database';

const testDbPath = path.join(os.tmpdir(), 'sheetsync-tests', 'sheetsync.db');
const testExportDir = path.join(os.tmpdir(), 'sheetsync-test-exports');

describe('Report Export', () => {
  beforeEach(async () => {
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    if (!fs.existsSync(testExportDir)) fs.mkdirSync(testExportDir, { recursive: true });
    closeDb();
  });

  afterEach(() => {
    closeDb();
    // Clean up export files
    if (fs.existsSync(testExportDir)) {
      for (const file of fs.readdirSync(testExportDir)) {
        fs.unlinkSync(path.join(testExportDir, file));
      }
    }
  });

  // Helper: simulate the report aggregation logic (mirrors ReportsPage)
  function aggregateData(
    records: { row_data: Record<string, unknown> }[],
    groupByField: string,
    metrics: string[],
  ) {
    const groups = new Map<string, Record<string, number[]>>();

    for (const record of records) {
      const groupVal = String(record.row_data[groupByField] ?? 'N/A');
      if (!groups.has(groupVal)) groups.set(groupVal, {});
      const group = groups.get(groupVal)!;

      for (const metric of metrics) {
        if (!group[metric]) group[metric] = [];
        const val = record.row_data[metric];
        if (val !== null && val !== undefined && !isNaN(Number(val))) {
          group[metric].push(Number(val));
        }
      }
    }

    return Array.from(groups.entries()).map(([key, metricData]) => {
      const row: Record<string, unknown> = { [groupByField]: key };
      for (const m of metrics) {
        const values = metricData[m] || [];
        const sum = values.reduce((a, b) => a + b, 0);
        row[`${m} (sum)`] = sum;
        row[`${m} (avg)`] = values.length > 0 ? Number((sum / values.length).toFixed(2)) : 0;
        row[`${m} (count)`] = values.length;
        row[`${m} (min)`] = values.length > 0 ? Math.min(...values) : 0;
        row[`${m} (max)`] = values.length > 0 ? Math.max(...values) : 0;
      }
      row['Count'] = metricData[metrics[0]]?.length ?? 0;
      return row;
    });
  }

  describe('Aggregation logic', () => {
    it('should group records by a dimension field', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { Product: 'Widget A', Revenue: 100 },
        { Product: 'Widget A', Revenue: 200 },
        { Product: 'Widget B', Revenue: 300 },
      ]);

      const { rows } = await queryRecords({ limit: 999, offset: 0 });
      const aggregated = aggregateData(rows as any[], 'Product', ['Revenue']);

      expect(aggregated).toHaveLength(2);

      const widgetA = aggregated.find((r) => r['Product'] === 'Widget A');
      const widgetB = aggregated.find((r) => r['Product'] === 'Widget B');

      expect(widgetA).toBeDefined();
      expect(widgetA!['Revenue (sum)']).toBe(300);
      expect(widgetA!['Revenue (avg)']).toBe(150);
      expect(widgetA!['Revenue (count)']).toBe(2);
      expect(widgetA!['Revenue (min)']).toBe(100);
      expect(widgetA!['Revenue (max)']).toBe(200);

      expect(widgetB!['Revenue (sum)']).toBe(300);
      expect(widgetB!['Revenue (count)']).toBe(1);
    });

    it('should handle multiple metrics', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { Product: 'A', Revenue: 100, Cost: 50 },
        { Product: 'A', Revenue: 200, Cost: 80 },
      ]);

      const { rows } = await queryRecords({ limit: 999, offset: 0 });
      const aggregated = aggregateData(rows as any[], 'Product', ['Revenue', 'Cost']);

      expect(aggregated).toHaveLength(1);
      expect(aggregated[0]['Revenue (sum)']).toBe(300);
      expect(aggregated[0]['Cost (sum)']).toBe(130);
    });

    it('should handle empty dataset', () => {
      const aggregated = aggregateData([], 'Product', ['Revenue']);
      expect(aggregated).toHaveLength(0);
    });

    it('should handle null metric values by excluding them', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { Product: 'A', Revenue: 100 },
        { Product: 'A', Revenue: null },
        { Product: 'A', Revenue: 200 },
      ]);

      const { rows } = await queryRecords({ limit: 999, offset: 0 });
      const aggregated = aggregateData(rows as any[], 'Product', ['Revenue']);

      expect(aggregated[0]['Revenue (sum)']).toBe(300);
      expect(aggregated[0]['Revenue (count)']).toBe(2); // null excluded
      expect(aggregated[0]['Revenue (avg)']).toBe(150);
    });

    it('should group N/A for missing group values', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { Product: null, Revenue: 100 },
        { Product: 'A', Revenue: 200 },
      ]);

      const { rows } = await queryRecords({ limit: 999, offset: 0 });
      const aggregated = aggregateData(rows as any[], 'Product', ['Revenue']);

      expect(aggregated).toHaveLength(2);
      const naGroup = aggregated.find((r) => r['Product'] === 'N/A');
      expect(naGroup).toBeDefined();
      expect(naGroup!['Revenue (sum)']).toBe(100);
    });
  });

  describe('Column selection for export', () => {
    it('should filter rows to only include selected columns', () => {
      const rows = [
        { Product: 'A', 'Revenue (sum)': 300, 'Revenue (avg)': 150, 'Cost (sum)': 130, Count: 2 },
        { Product: 'B', 'Revenue (sum)': 500, 'Revenue (avg)': 250, 'Cost (sum)': 200, Count: 2 },
      ];
      const selectedColumns = ['Product', 'Revenue (sum)', 'Count'];

      const filtered = rows.map((row) => {
        const result: Record<string, unknown> = {};
        for (const col of selectedColumns) {
          result[col] = row[col as keyof typeof row];
        }
        return result;
      });

      expect(Object.keys(filtered[0])).toEqual(['Product', 'Revenue (sum)', 'Count']);
      expect(Object.keys(filtered[0])).not.toContain('Revenue (avg)');
      expect(Object.keys(filtered[0])).not.toContain('Cost (sum)');
      expect(filtered[0]['Product']).toBe('A');
      expect(filtered[0]['Revenue (sum)']).toBe(300);
    });

    it('should handle selecting a single column', () => {
      const rows = [{ A: 1, B: 2, C: 3 }];
      const filtered = rows.map((row) => ({ A: row.A }));

      expect(Object.keys(filtered[0])).toEqual(['A']);
    });

    it('should handle selecting all columns', () => {
      const rows = [{ A: 1, B: 2, C: 3 }];
      const allCols = Object.keys(rows[0]);
      const filtered = rows.map((row) => {
        const result: Record<string, unknown> = {};
        for (const col of allCols) result[col] = row[col as keyof typeof row];
        return result;
      });

      expect(Object.keys(filtered[0])).toEqual(['A', 'B', 'C']);
    });
  });

  describe('Export file generation', () => {
    it('should write XLSX file with correct data', () => {
      const rows = [
        { Product: 'Widget A', Revenue: 300 },
        { Product: 'Widget B', Revenue: 500 },
      ];

      const outPath = path.join(testExportDir, 'test-report.xlsx');
      const worksheet = XLSX.utils.json_to_sheet(rows, { header: ['Product', 'Revenue'] });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
      XLSX.writeFile(workbook, outPath);

      // Read it back
      expect(fs.existsSync(outPath)).toBe(true);
      const wb = XLSX.readFile(outPath);
      const data = XLSX.utils.sheet_to_json(wb.Sheets['Report']);
      expect(data).toHaveLength(2);
      expect((data[0] as any).Product).toBe('Widget A');
      expect((data[0] as any).Revenue).toBe(300);
    });

    it('should write CSV file with correct data', () => {
      const rows = [
        { Product: 'Widget A', Revenue: 300, Cost: 150 },
      ];

      const outPath = path.join(testExportDir, 'test-report.csv');
      const worksheet = XLSX.utils.json_to_sheet(rows, { header: ['Product', 'Revenue', 'Cost'] });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
      XLSX.writeFile(workbook, outPath, { bookType: 'csv' });

      expect(fs.existsSync(outPath)).toBe(true);
      const content = fs.readFileSync(outPath, 'utf-8');
      expect(content).toContain('Product');
      expect(content).toContain('Widget A');
      expect(content).toContain('300');
    });

    it('should write TSV file with tab separators', () => {
      const rows = [{ A: 'hello', B: 'world' }];

      const outPath = path.join(testExportDir, 'test-report.tsv');
      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
      XLSX.writeFile(workbook, outPath, { bookType: 'csv', FS: '\t' } as any);

      const content = fs.readFileSync(outPath, 'utf-8');
      expect(content).toContain('\t');
      expect(content).toContain('hello');
    });

    it('should write XLS (legacy) file', () => {
      const rows = [{ Product: 'Widget A', Revenue: 300 }];

      const outPath = path.join(testExportDir, 'test-report.xls');
      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
      XLSX.writeFile(workbook, outPath, { bookType: 'biff8' });

      expect(fs.existsSync(outPath)).toBe(true);
      const wb = XLSX.readFile(outPath);
      const data = XLSX.utils.sheet_to_json(wb.Sheets['Report']);
      expect((data[0] as any).Product).toBe('Widget A');
    });

    it('should only include selected columns in export', () => {
      const rows = [
        { Product: 'A', 'Revenue (sum)': 300, 'Revenue (avg)': 150, Count: 2 },
      ];
      const selectedCols = ['Product', 'Revenue (sum)'];

      const filtered = rows.map((row) => {
        const result: Record<string, unknown> = {};
        for (const col of selectedCols) result[col] = row[col as keyof typeof row];
        return result;
      });

      const outPath = path.join(testExportDir, 'filtered-report.xlsx');
      const worksheet = XLSX.utils.json_to_sheet(filtered, { header: selectedCols });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
      XLSX.writeFile(workbook, outPath);

      const wb = XLSX.readFile(outPath);
      const data = XLSX.utils.sheet_to_json(wb.Sheets['Report']);
      const exportedCols = Object.keys(data[0] as any);
      expect(exportedCols).toEqual(['Product', 'Revenue (sum)']);
      expect(exportedCols).not.toContain('Revenue (avg)');
      expect(exportedCols).not.toContain('Count');
    });
  });
});
