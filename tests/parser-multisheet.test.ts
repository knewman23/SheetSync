import { describe, it, expect } from 'vitest';
import { parseFile } from '../src/main/parser';
import path from 'path';

const testDataDir = path.join(__dirname, '..', 'test-data');

describe('Parser — Multi-sheet files', () => {
  it('should parse all 12 sheets from multi-month workbook', () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));

    expect(sheets).toHaveLength(12);
  });

  it('should name each sheet after its month', () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));
    const names = sheets.map((s) => s.sheetName);

    expect(names).toContain('January');
    expect(names).toContain('June');
    expect(names).toContain('December');
  });

  it('should have 20 rows per sheet', () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));

    for (const sheet of sheets) {
      expect(sheet.totalRows).toBe(20);
    }
  });

  it('should have consistent columns across all sheets', () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));
    const firstHeaders = JSON.stringify(sheets[0].headers);

    for (const sheet of sheets) {
      expect(JSON.stringify(sheet.headers)).toBe(firstHeaders);
    }
  });

  it('should have expected columns in multi-month file', () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));

    expect(sheets[0].headers).toEqual([
      'Month', 'Product', 'Region', 'Units Sold', 'Revenue', 'Cost',
    ]);
  });

  it('should respect preview limit across all sheets', () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'), 3);

    expect(sheets).toHaveLength(12);
    for (const sheet of sheets) {
      expect(sheet.rows).toHaveLength(3);
      expect(sheet.totalRows).toBe(20); // totalRows still full count
    }
  });

  it('should parse numeric values correctly in multi-sheet file', () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));
    const firstRow = sheets[0].rows[0];

    expect(typeof firstRow['Units Sold']).toBe('number');
    expect(typeof firstRow['Revenue']).toBe('number');
    expect(typeof firstRow['Cost']).toBe('number');
  });
});
