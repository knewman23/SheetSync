import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import {
  createImport,
  insertRecords,
  createField,
  closeDb,
} from '../src/main/database';
import { findDuplicates } from '../src/main/duplicates';

const testDbPath = path.join(os.tmpdir(), 'sheetsync-tests', 'sheetsync.db');

describe('Duplicate Detection', () => {
  beforeEach(async () => {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    closeDb();
  });

  afterEach(() => {
    closeDb();
  });

  it('should find exact duplicates', async () => {
    await createField('Month', 'date');
    await createField('Product', 'dimension');
    await createField('Revenue', 'metric');

    const imp = await createImport('existing.xlsx');
    await insertRecords(imp.id, [
      { Month: 'January 2024', Product: 'Widget A', Revenue: 4500 },
      { Month: 'February 2024', Product: 'Widget B', Revenue: 3600 },
    ]);

    const incoming = [
      { Month: 'January 2024', Product: 'Widget A', Revenue: 4500 },
    ];

    const duplicates = await findDuplicates(incoming, ['Month', 'Product']);

    expect(duplicates).toHaveLength(1);
    expect(duplicates[0].incomingIndex).toBe(0);
    expect(duplicates[0].matchedFields).toContain('Month');
    expect(duplicates[0].matchedFields).toContain('Product');
    expect(duplicates[0].similarity).toBe(1); // exact match
  });

  it('should find partial duplicates (same keys, different metrics)', async () => {
    const imp = await createImport('existing.xlsx');
    await insertRecords(imp.id, [
      { Month: 'January 2024', Product: 'Widget A', Revenue: 4500 },
    ]);

    const incoming = [
      { Month: 'January 2024', Product: 'Widget A', Revenue: 9999 },
    ];

    const duplicates = await findDuplicates(incoming, ['Month', 'Product']);

    expect(duplicates).toHaveLength(1);
    expect(duplicates[0].similarity).toBeLessThan(1); // not exact
  });

  it('should not flag non-duplicates', async () => {
    const imp = await createImport('existing.xlsx');
    await insertRecords(imp.id, [
      { Month: 'January 2024', Product: 'Widget A', Revenue: 4500 },
    ]);

    const incoming = [
      { Month: 'March 2024', Product: 'Widget A', Revenue: 5000 },
    ];

    const duplicates = await findDuplicates(incoming, ['Month', 'Product']);

    expect(duplicates).toHaveLength(0);
  });

  it('should return empty array when no key fields provided', async () => {
    const imp = await createImport('existing.xlsx');
    await insertRecords(imp.id, [{ Month: 'January 2024' }]);

    const duplicates = await findDuplicates([{ Month: 'January 2024' }], []);

    expect(duplicates).toHaveLength(0);
  });

  it('should return empty array when no incoming rows', async () => {
    const duplicates = await findDuplicates([], ['Month']);

    expect(duplicates).toHaveLength(0);
  });

  it('should return empty array when database is empty', async () => {
    const incoming = [{ Month: 'January 2024', Product: 'Widget A' }];
    const duplicates = await findDuplicates(incoming, ['Month', 'Product']);

    expect(duplicates).toHaveLength(0);
  });

  it('should handle case-insensitive matching', async () => {
    const imp = await createImport('existing.xlsx');
    await insertRecords(imp.id, [
      { Product: 'Widget A' },
    ]);

    const incoming = [{ Product: 'widget a' }];
    const duplicates = await findDuplicates(incoming, ['Product']);

    expect(duplicates).toHaveLength(1);
  });

  it('should handle multiple duplicates in a single import', async () => {
    const imp = await createImport('existing.xlsx');
    await insertRecords(imp.id, [
      { Month: 'Jan', Product: 'A' },
      { Month: 'Feb', Product: 'B' },
    ]);

    const incoming = [
      { Month: 'Jan', Product: 'A' },
      { Month: 'Feb', Product: 'B' },
      { Month: 'Mar', Product: 'C' },
    ];

    const duplicates = await findDuplicates(incoming, ['Month', 'Product']);

    expect(duplicates).toHaveLength(2);
    expect(duplicates[0].incomingIndex).toBe(0);
    expect(duplicates[1].incomingIndex).toBe(1);
  });

  it('should ignore null values when matching', async () => {
    const imp = await createImport('existing.xlsx');
    await insertRecords(imp.id, [
      { Month: 'January', Product: null },
    ]);

    const incoming = [{ Month: 'January', Product: null }];
    const duplicates = await findDuplicates(incoming, ['Month', 'Product']);

    // Null values should NOT match (empty string normalization means they don't count)
    expect(duplicates).toHaveLength(0);
  });
});
