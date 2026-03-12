import { describe, it, expect } from 'vitest';
import { parseFile } from '../src/main/parser';
import path from 'path';

const testDataDir = path.join(__dirname, '..', 'test-data');

describe('Parser', () => {
  describe('parseFile — XLSX files', () => {
    it('should parse monthly sales xlsx and return correct structure', () => {
      const sheets = parseFile(path.join(testDataDir, 'monthly-sales-2024.xlsx'));

      expect(sheets).toHaveLength(1);
      expect(sheets[0].sheetName).toBe('Sales');
      expect(sheets[0].totalRows).toBe(18);
      expect(sheets[0].headers).toEqual(['Month', 'Product', 'Units Sold', 'Revenue', 'Cost']);
    });

    it('should return all rows when no preview limit is set', () => {
      const sheets = parseFile(path.join(testDataDir, 'monthly-sales-2024.xlsx'));

      expect(sheets[0].rows).toHaveLength(18);
    });

    it('should respect preview limit', () => {
      const sheets = parseFile(path.join(testDataDir, 'monthly-sales-2024.xlsx'), 5);

      expect(sheets[0].rows).toHaveLength(5);
      expect(sheets[0].totalRows).toBe(18); // total should still reflect full file
    });

    it('should parse numeric values as numbers', () => {
      const sheets = parseFile(path.join(testDataDir, 'monthly-sales-2024.xlsx'));
      const firstRow = sheets[0].rows[0];

      expect(typeof firstRow['Units Sold']).toBe('number');
      expect(typeof firstRow['Revenue']).toBe('number');
      expect(typeof firstRow['Cost']).toBe('number');
      expect(firstRow['Units Sold']).toBe(150);
      expect(firstRow['Revenue']).toBe(4500);
    });

    it('should parse string values as strings', () => {
      const sheets = parseFile(path.join(testDataDir, 'monthly-sales-2024.xlsx'));
      const firstRow = sheets[0].rows[0];

      expect(typeof firstRow['Month']).toBe('string');
      expect(typeof firstRow['Product']).toBe('string');
      expect(firstRow['Month']).toBe('January 2024');
      expect(firstRow['Product']).toBe('Widget A');
    });

    it('should parse regional breakdown with different column names', () => {
      const sheets = parseFile(path.join(testDataDir, 'q4-regional-breakdown.xlsx'));

      expect(sheets[0].headers).toEqual([
        'Sales Period', 'Item', 'Territory', 'Qty', 'Total Sales', 'Margin',
      ]);
      expect(sheets[0].totalRows).toBe(21);
    });
  });

  describe('parseFile — CSV files', () => {
    it('should parse CSV inventory report', () => {
      const sheets = parseFile(path.join(testDataDir, 'sku-inventory-report.csv'));

      expect(sheets).toHaveLength(1);
      expect(sheets[0].totalRows).toBe(10);
      expect(sheets[0].headers).toContain('SKU');
      expect(sheets[0].headers).toContain('Description');
      expect(sheets[0].headers).toContain('Unit Price');
    });

    it('should parse CSV numeric values correctly', () => {
      const sheets = parseFile(path.join(testDataDir, 'sku-inventory-report.csv'));
      const firstRow = sheets[0].rows[0];

      expect(typeof firstRow['On Hand']).toBe('number');
      expect(typeof firstRow['Unit Price']).toBe('number');
      expect(firstRow['On Hand']).toBe(340);
    });
  });

  describe('parseFile — edge cases', () => {
    it('should handle the duplicate test file', () => {
      const sheets = parseFile(path.join(testDataDir, 'july-update-with-corrections.xlsx'));

      expect(sheets[0].totalRows).toBe(5);
      expect(sheets[0].headers).toEqual(['Month', 'Product', 'Units Sold', 'Revenue', 'Cost']);
    });

    it('should return all rows when preview limit is 0 (falsy)', () => {
      const sheets = parseFile(path.join(testDataDir, 'monthly-sales-2024.xlsx'), 0);

      // 0 is falsy in JS, so previewLimit ? ... : allRows returns all rows
      expect(sheets[0].rows).toHaveLength(18);
      expect(sheets[0].totalRows).toBe(18);
    });
  });
});
