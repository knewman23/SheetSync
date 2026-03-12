import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { parseFile } from '../src/main/parser';
import {
  createField,
  createImport,
  createFieldMapping,
  insertRecords,
  updateImportRowCount,
  queryRecords,
  listFields,
  countRecords,
  closeDb,
} from '../src/main/database';
import { findDuplicates } from '../src/main/duplicates';

const testDataDir = path.join(__dirname, '..', 'test-data');
const testDbPath = path.join(os.tmpdir(), 'sheetsync-tests', 'sheetsync.db');

describe('Integration — Full Import Workflow', () => {
  beforeEach(async () => {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    closeDb();
  });

  afterEach(() => {
    closeDb();
  });

  it('should import monthly-sales-2024.xlsx end to end', async () => {
    // Step 1: Parse the file
    const sheets = parseFile(path.join(testDataDir, 'monthly-sales-2024.xlsx'));
    expect(sheets).toHaveLength(1);
    const sheet = sheets[0];

    // Step 2: Create fields for each column
    const fieldMonth = await createField('Month', 'date');
    const fieldProduct = await createField('Product', 'dimension');
    const fieldUnits = await createField('Units Sold', 'metric');
    const fieldRevenue = await createField('Revenue', 'metric');
    const fieldCost = await createField('Cost', 'metric');

    // Step 3: Create import record
    const importRecord = await createImport('monthly-sales-2024.xlsx');

    // Step 4: Create field mappings
    await createFieldMapping(importRecord.id, 'Month', fieldMonth.id);
    await createFieldMapping(importRecord.id, 'Product', fieldProduct.id);
    await createFieldMapping(importRecord.id, 'Units Sold', fieldUnits.id);
    await createFieldMapping(importRecord.id, 'Revenue', fieldRevenue.id);
    await createFieldMapping(importRecord.id, 'Cost', fieldCost.id);

    // Step 5: Transform and insert rows
    const fieldMap: Record<string, string> = {
      'Month': 'Month',
      'Product': 'Product',
      'Units Sold': 'Units Sold',
      'Revenue': 'Revenue',
      'Cost': 'Cost',
    };

    const transformedRows = sheet.rows.map((row) => {
      const transformed: Record<string, unknown> = {};
      for (const [source, target] of Object.entries(fieldMap)) {
        transformed[target] = row[source];
      }
      return transformed;
    });

    const count = await insertRecords(importRecord.id, transformedRows);
    await updateImportRowCount(importRecord.id, count);

    // Verify
    expect(count).toBe(18);
    expect(await countRecords()).toBe(18);

    const fields = await listFields();
    expect(fields).toHaveLength(5);

    // Check data integrity
    const { rows } = await queryRecords({ limit: 1, sortBy: 'Revenue', sortDir: 'DESC' });
    const topRow = (rows[0] as any).row_data;
    expect(topRow.Revenue).toBe(12500); // April Gadget X has highest revenue
    expect(topRow.Product).toBe('Gadget X');
  });

  it('should import a second file with different column names into the same schema', async () => {
    // First import: create the base fields
    await createField('Month', 'date');
    await createField('Product', 'dimension');
    await createField('Revenue', 'metric');

    const imp1 = await createImport('file1.xlsx');
    await insertRecords(imp1.id, [
      { Month: 'January', Product: 'Widget A', Revenue: 1000 },
    ]);

    // Second import: map different column names to existing fields
    // "Sales Period" → Month, "Item" → Product, "Total Sales" → Revenue
    const sheets = parseFile(path.join(testDataDir, 'q4-regional-breakdown.xlsx'));
    const sheet = sheets[0];

    const imp2 = await createImport('q4-regional-breakdown.xlsx');
    const territoryField = await createField('Territory', 'dimension');
    const qtyField = await createField('Qty', 'metric');
    const marginField = await createField('Margin', 'metric');

    const columnMap: Record<string, string> = {
      'Sales Period': 'Month',
      'Item': 'Product',
      'Territory': 'Territory',
      'Qty': 'Qty',
      'Total Sales': 'Revenue',
      'Margin': 'Margin',
    };

    const rows = sheet.rows.map((row) => {
      const transformed: Record<string, unknown> = {};
      for (const [source, target] of Object.entries(columnMap)) {
        transformed[target] = row[source];
      }
      return transformed;
    });

    const count = await insertRecords(imp2.id, rows);
    await updateImportRowCount(imp2.id, count);

    // Verify combined data
    const totalRecords = await countRecords();
    expect(totalRecords).toBe(22); // 1 from first import + 21 from second

    const fields = await listFields();
    expect(fields).toHaveLength(6); // Month, Product, Revenue + Territory, Qty, Margin
  });

  it('should detect duplicates when importing overlapping data', async () => {
    // Import base data
    const imp1 = await createImport('monthly-sales-2024.xlsx');
    await insertRecords(imp1.id, [
      { Month: 'January 2024', Product: 'Widget A', Revenue: 4500 },
      { Month: 'February 2024', Product: 'Widget A', Revenue: 5250 },
      { Month: 'March 2024', Product: 'Widget A', Revenue: 4800 },
    ]);

    // Parse the duplicate test file
    const sheets = parseFile(path.join(testDataDir, 'july-update-with-corrections.xlsx'));
    const incoming = sheets[0].rows.map((row) => ({
      Month: row['Month'],
      Product: row['Product'],
      'Units Sold': row['Units Sold'],
      Revenue: row['Revenue'],
      Cost: row['Cost'],
    }));

    // Check for duplicates on Month + Product
    const duplicates = await findDuplicates(incoming, ['Month', 'Product']);

    // Should find: Jan Widget A (exact dup) and Feb Widget A (updated numbers)
    expect(duplicates).toHaveLength(2);

    // The July rows should NOT be flagged as duplicates
    const duplicateIndices = duplicates.map((d) => d.incomingIndex);
    expect(duplicateIndices).toContain(0); // January Widget A
    expect(duplicateIndices).toContain(1); // February Widget A
  });

  it('should handle the full CSV import workflow', async () => {
    const sheets = parseFile(path.join(testDataDir, 'sku-inventory-report.csv'));
    expect(sheets).toHaveLength(1);

    const sheet = sheets[0];
    const imp = await createImport('sku-inventory-report.csv');

    // Create fields
    await createField('SKU', 'dimension');
    await createField('Description', 'dimension');
    await createField('Category', 'dimension');
    await createField('On Hand', 'metric');
    await createField('Reorder Point', 'metric');
    await createField('Unit Price', 'metric');
    await createField('Total Value', 'metric');

    const rows = sheet.rows.map((row) => ({ ...row }));
    const count = await insertRecords(imp.id, rows);

    expect(count).toBe(10);

    // Query with sorting
    const { rows: sorted } = await queryRecords({
      limit: 3,
      sortBy: 'Total Value',
      sortDir: 'DESC',
    });

    const topItem = (sorted[0] as any).row_data;
    expect(topItem.SKU).toBe('GX-001'); // Gadget X Base has highest value
    expect(topItem['Total Value']).toBe(22500);
  });
});
