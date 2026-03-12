import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { parseFile } from '../src/main/parser';
import {
  createField,
  createImport,
  insertRecords,
  queryRecords,
  countRecords,
  closeDb,
} from '../src/main/database';

const testDataDir = path.join(__dirname, '..', 'test-data');
const testDbPath = path.join(os.tmpdir(), 'sheetsync-tests', 'sheetsync.db');

describe('Integration — Multi-sheet Import Workflow', () => {
  beforeEach(async () => {
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    closeDb();
  });

  afterEach(() => {
    closeDb();
  });

  it('should import all sheets from multi-month workbook', async () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));
    expect(sheets).toHaveLength(12);

    // Create fields once
    await createField('Month', 'date');
    await createField('Product', 'dimension');
    await createField('Region', 'dimension');
    await createField('Units Sold', 'metric');
    await createField('Revenue', 'metric');
    await createField('Cost', 'metric');

    // Import each sheet (simulates the multi-sheet import flow)
    let totalImported = 0;
    for (const sheet of sheets) {
      const imp = await createImport(`multi-month-${sheet.sheetName}.xlsx`);
      const rows = sheet.rows.map((row) => ({ ...row }));
      const count = await insertRecords(imp.id, rows);
      totalImported += count;
    }

    expect(totalImported).toBe(240); // 12 sheets * 20 rows
    expect(await countRecords()).toBe(240);
  });

  it('should import a subset of sheets', async () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));

    await createField('Month', 'date');
    await createField('Product', 'dimension');
    await createField('Region', 'dimension');
    await createField('Units Sold', 'metric');
    await createField('Revenue', 'metric');
    await createField('Cost', 'metric');

    // Only import Q1 (first 3 sheets)
    const selectedIndices = [0, 1, 2];
    let totalImported = 0;

    for (const idx of selectedIndices) {
      const sheet = sheets[idx];
      const imp = await createImport(`q1-${sheet.sheetName}.xlsx`);
      const count = await insertRecords(imp.id, sheet.rows.map((r) => ({ ...r })));
      totalImported += count;
    }

    expect(totalImported).toBe(60); // 3 sheets * 20 rows
    expect(await countRecords()).toBe(60);
  });

  it('should apply same column mapping across all sheets', async () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));

    // Create fields that map to some (not all) columns
    await createField('Month', 'date');
    await createField('Product', 'dimension');
    await createField('Revenue', 'metric');

    // Only map 3 of the 6 columns (simulates user skipping some)
    const columnMap: Record<string, string> = {
      'Month': 'Month',
      'Product': 'Product',
      'Revenue': 'Revenue',
    };

    for (const sheet of sheets.slice(0, 2)) {
      const imp = await createImport(`mapped-${sheet.sheetName}.xlsx`);
      const transformed = sheet.rows.map((row) => {
        const result: Record<string, unknown> = {};
        for (const [source, target] of Object.entries(columnMap)) {
          result[target] = row[source];
        }
        return result;
      });
      await insertRecords(imp.id, transformed);
    }

    const { rows } = await queryRecords({ limit: 1, offset: 0 });
    const firstRow = (rows[0] as any).row_data;

    // Only mapped columns should be present
    expect(firstRow).toHaveProperty('Month');
    expect(firstRow).toHaveProperty('Product');
    expect(firstRow).toHaveProperty('Revenue');
    expect(firstRow).not.toHaveProperty('Region');
    expect(firstRow).not.toHaveProperty('Units Sold');
    expect(firstRow).not.toHaveProperty('Cost');
  });

  it('should support querying data imported from multiple sheets', async () => {
    const sheets = parseFile(path.join(testDataDir, 'multi-month-sales-2024.xlsx'));

    await createField('Month', 'date');
    await createField('Product', 'dimension');
    await createField('Revenue', 'metric');

    // Import Jan and Feb
    for (const sheet of sheets.slice(0, 2)) {
      const imp = await createImport(sheet.sheetName);
      await insertRecords(imp.id, sheet.rows.map((r) => ({
        Month: r['Month'],
        Product: r['Product'],
        Revenue: r['Revenue'],
      })));
    }

    // Query with filter
    const { rows, total } = await queryRecords({
      limit: 999,
      offset: 0,
      filters: [{ field: 'Product', operator: '=', value: 'Widget A' }],
    });

    // Should have Widget A entries from both Jan and Feb (4 regions each)
    expect(total).toBe(8);

    // Query with sort
    const { rows: sorted } = await queryRecords({
      limit: 1,
      sortBy: 'Revenue',
      sortDir: 'DESC',
    });
    const topRevenue = (sorted[0] as any).row_data.Revenue;
    expect(typeof topRevenue).toBe('number');
    expect(topRevenue).toBeGreaterThan(0);
  });
});
