import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';

// Import after mock setup (setup.ts runs first)
import {
  getDb,
  listFields,
  createField,
  updateField,
  deleteField,
  listImports,
  createImport,
  updateImportRowCount,
  createFieldMapping,
  insertRecords,
  queryRecords,
  countRecords,
  updateRecord,
  deleteRecord,
  closeDb,
} from '../src/main/database';

const testDbPath = path.join(os.tmpdir(), 'sheetsync-tests', 'sheetsync.db');

describe('Database', () => {
  beforeEach(async () => {
    // Remove existing test database to start fresh
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    // Force re-initialization by closing any existing connection
    closeDb();
  });

  afterEach(() => {
    closeDb();
  });

  // --- Fields ---

  describe('Fields CRUD', () => {
    it('should create a field and return it', async () => {
      const field = await createField('Revenue', 'metric');

      expect(field).toBeDefined();
      expect(field.name).toBe('Revenue');
      expect(field.type).toBe('metric');
      expect(field.id).toBeGreaterThan(0);
    });

    it('should create fields with different types', async () => {
      const dim = await createField('Product', 'dimension');
      const met = await createField('Revenue', 'metric');
      const dat = await createField('Order Date', 'date');

      expect(dim.type).toBe('dimension');
      expect(met.type).toBe('metric');
      expect(dat.type).toBe('date');
    });

    it('should list all fields sorted by name', async () => {
      await createField('Zebra', 'dimension');
      await createField('Alpha', 'metric');
      await createField('Middle', 'date');

      const fields = await listFields();

      expect(fields).toHaveLength(3);
      expect(fields[0].name).toBe('Alpha');
      expect(fields[1].name).toBe('Middle');
      expect(fields[2].name).toBe('Zebra');
    });

    it('should update a field name and type', async () => {
      const field = await createField('Rev', 'dimension');
      const updated = await updateField(field.id, { name: 'Revenue', type: 'metric' });

      expect(updated.name).toBe('Revenue');
      expect(updated.type).toBe('metric');
      expect(updated.id).toBe(field.id);
    });

    it('should delete a field', async () => {
      const field = await createField('Temp', 'dimension');
      await deleteField(field.id);

      const fields = await listFields();
      expect(fields).toHaveLength(0);
    });

    it('should enforce unique field names', async () => {
      await createField('Revenue', 'metric');

      await expect(createField('Revenue', 'metric')).rejects.toThrow();
    });
  });

  // --- Imports ---

  describe('Imports', () => {
    it('should create an import record', async () => {
      const imp = await createImport('test-file.xlsx');

      expect(imp.filename).toBe('test-file.xlsx');
      expect(imp.row_count).toBe(0);
      expect(imp.id).toBeGreaterThan(0);
    });

    it('should update import row count', async () => {
      const imp = await createImport('test-file.xlsx');
      await updateImportRowCount(imp.id, 42);

      const imports = await listImports();
      expect(imports[0].row_count).toBe(42);
    });

    it('should list imports with most recent first (by id descending)', async () => {
      const first = await createImport('first.xlsx');
      const second = await createImport('second.xlsx');

      const imports = await listImports();
      expect(imports).toHaveLength(2);
      // Both may have same timestamp, but second has higher id
      expect(imports[0].id).toBeGreaterThan(imports[1].id);
    });
  });

  // --- Field Mappings ---

  describe('Field Mappings', () => {
    it('should create a field mapping', async () => {
      const field = await createField('Revenue', 'metric');
      const imp = await createImport('test.xlsx');
      const mapping = await createFieldMapping(imp.id, 'Rev Column', field.id);

      expect(mapping.import_id).toBe(imp.id);
      expect(mapping.source_column).toBe('Rev Column');
      expect(mapping.field_id).toBe(field.id);
    });
  });

  // --- Records ---

  describe('Records', () => {
    it('should insert records and return count', async () => {
      const imp = await createImport('test.xlsx');
      const rows = [
        { Product: 'Widget A', Revenue: 1000 },
        { Product: 'Widget B', Revenue: 2000 },
        { Product: 'Gadget X', Revenue: 3000 },
      ];

      const count = await insertRecords(imp.id, rows);
      expect(count).toBe(3);
    });

    it('should query records with pagination', async () => {
      const imp = await createImport('test.xlsx');
      const rows = Array.from({ length: 10 }, (_, i) => ({
        Product: `Item ${i}`,
        Revenue: (i + 1) * 100,
      }));
      await insertRecords(imp.id, rows);

      const page1 = await queryRecords({ limit: 3, offset: 0 });
      expect(page1.rows).toHaveLength(3);
      expect(page1.total).toBe(10);

      const page2 = await queryRecords({ limit: 3, offset: 3 });
      expect(page2.rows).toHaveLength(3);
    });

    it('should query records with sorting', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { Product: 'B', Revenue: 200 },
        { Product: 'A', Revenue: 300 },
        { Product: 'C', Revenue: 100 },
      ]);

      const result = await queryRecords({ sortBy: 'Revenue', sortDir: 'DESC', limit: 10 });
      const rows = result.rows as any[];
      expect(rows[0].row_data.Revenue).toBe(300);
      expect(rows[1].row_data.Revenue).toBe(200);
      expect(rows[2].row_data.Revenue).toBe(100);
    });

    it('should count records', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { a: 1 },
        { a: 2 },
      ]);

      const count = await countRecords();
      expect(count).toBe(2);
    });

    it('should update a record', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [{ Product: 'Old', Revenue: 100 }]);

      const { rows } = await queryRecords({ limit: 1 });
      const record = rows[0] as any;

      await updateRecord(record.id, { Product: 'New', Revenue: 999 });

      const { rows: updated } = await queryRecords({ limit: 1 });
      const updatedRecord = updated[0] as any;
      expect(updatedRecord.row_data.Product).toBe('New');
      expect(updatedRecord.row_data.Revenue).toBe(999);
    });

    it('should delete a record', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [{ a: 1 }, { a: 2 }]);

      const { rows } = await queryRecords({ limit: 10 });
      const firstId = (rows[0] as any).id;

      await deleteRecord(firstId);

      const count = await countRecords();
      expect(count).toBe(1);
    });

    it('should handle empty row data', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [{}]);

      const { rows } = await queryRecords({ limit: 1 });
      expect((rows[0] as any).row_data).toEqual({});
    });

    it('should handle null values in row data', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [{ Product: 'Widget', Revenue: null }]);

      const { rows } = await queryRecords({ limit: 1 });
      expect((rows[0] as any).row_data.Revenue).toBeNull();
    });
  });

  // --- Filters ---

  describe('Record filtering', () => {
    it('should filter records by field value', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { Product: 'Widget A', Revenue: 100 },
        { Product: 'Widget B', Revenue: 200 },
        { Product: 'Widget A', Revenue: 150 },
      ]);

      const result = await queryRecords({
        limit: 10,
        filters: [{ field: 'Product', operator: '=', value: 'Widget A' }],
      });

      expect(result.total).toBe(2);
      expect(result.rows).toHaveLength(2);
    });

    it('should filter records by numeric comparison', async () => {
      const imp = await createImport('test.xlsx');
      await insertRecords(imp.id, [
        { Revenue: 100 },
        { Revenue: 200 },
        { Revenue: 300 },
      ]);

      const result = await queryRecords({
        limit: 10,
        filters: [{ field: 'Revenue', operator: '>', value: 150 }],
      });

      expect(result.total).toBe(2);
    });
  });
});
