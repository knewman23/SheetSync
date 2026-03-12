import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import type { Field, Import, FieldMapping } from '../shared/types';

let db: SqlJsDatabase;
let dbPath: string;

export async function getDb(): Promise<SqlJsDatabase> {
  if (!db) {
    const SQL = await initSqlJs();
    dbPath = path.join(app.getPath('userData'), 'sheetsync.db');

    if (fs.existsSync(dbPath)) {
      const buffer = fs.readFileSync(dbPath);
      db = new SQL.Database(buffer);
    } else {
      db = new SQL.Database();
    }

    db.run('PRAGMA journal_mode = WAL');
    db.run('PRAGMA foreign_keys = ON');
    initializeSchema();
  }
  return db;
}

function saveToFile(): void {
  if (db && dbPath) {
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  }
}

function initializeSchema(): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS fields (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK (type IN ('dimension', 'metric', 'date')),
      format TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS imports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      imported_at TEXT NOT NULL DEFAULT (datetime('now')),
      row_count INTEGER NOT NULL DEFAULT 0
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS field_mappings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      import_id INTEGER NOT NULL REFERENCES imports(id) ON DELETE CASCADE,
      source_column TEXT NOT NULL,
      field_id INTEGER NOT NULL REFERENCES fields(id) ON DELETE CASCADE
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      import_id INTEGER NOT NULL REFERENCES imports(id) ON DELETE CASCADE,
      row_data TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  db.run('CREATE INDEX IF NOT EXISTS idx_records_import ON records(import_id)');
  saveToFile();
}

function queryAll(sql: string, params: unknown[] = []): unknown[] {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results: unknown[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function queryOne(sql: string, params: unknown[] = []): unknown | undefined {
  const results = queryAll(sql, params);
  return results[0];
}

function runSql(sql: string, params: unknown[] = []): void {
  db.run(sql, params);
}

// --- Fields ---

export async function listFields(): Promise<Field[]> {
  await getDb();
  return queryAll('SELECT * FROM fields ORDER BY name') as Field[];
}

export async function createField(name: string, type: Field['type'], format?: string): Promise<Field> {
  await getDb();
  runSql('INSERT INTO fields (name, type, format) VALUES (?, ?, ?)', [name, type, format ?? null]);
  const id = (queryOne('SELECT last_insert_rowid() as id') as { id: number }).id;
  saveToFile();
  return queryOne('SELECT * FROM fields WHERE id = ?', [id]) as Field;
}

export async function updateField(id: number, updates: Partial<Pick<Field, 'name' | 'type' | 'format'>>): Promise<Field> {
  await getDb();
  const fields: string[] = [];
  const values: unknown[] = [];

  if (updates.name !== undefined) { fields.push('name = ?'); values.push(updates.name); }
  if (updates.type !== undefined) { fields.push('type = ?'); values.push(updates.type); }
  if (updates.format !== undefined) { fields.push('format = ?'); values.push(updates.format); }

  fields.push("updated_at = datetime('now')");
  values.push(id);

  runSql(`UPDATE fields SET ${fields.join(', ')} WHERE id = ?`, values);
  saveToFile();
  return queryOne('SELECT * FROM fields WHERE id = ?', [id]) as Field;
}

export async function deleteField(id: number): Promise<void> {
  await getDb();
  runSql('DELETE FROM fields WHERE id = ?', [id]);
  saveToFile();
}

// --- Imports ---

export async function listImports(): Promise<Import[]> {
  await getDb();
  return queryAll('SELECT * FROM imports ORDER BY imported_at DESC, id DESC') as Import[];
}

export async function createImport(filename: string): Promise<Import> {
  await getDb();
  runSql('INSERT INTO imports (filename) VALUES (?)', [filename]);
  const id = (queryOne('SELECT last_insert_rowid() as id') as { id: number }).id;
  saveToFile();
  return queryOne('SELECT * FROM imports WHERE id = ?', [id]) as Import;
}

export async function updateImportRowCount(id: number, rowCount: number): Promise<void> {
  await getDb();
  runSql('UPDATE imports SET row_count = ? WHERE id = ?', [rowCount, id]);
  saveToFile();
}

// --- Field Mappings ---

export async function createFieldMapping(importId: number, sourceColumn: string, fieldId: number): Promise<FieldMapping> {
  await getDb();
  runSql('INSERT INTO field_mappings (import_id, source_column, field_id) VALUES (?, ?, ?)', [importId, sourceColumn, fieldId]);
  const id = (queryOne('SELECT last_insert_rowid() as id') as { id: number }).id;
  saveToFile();
  return queryOne('SELECT * FROM field_mappings WHERE id = ?', [id]) as FieldMapping;
}

// --- Records ---

export async function insertRecords(importId: number, rows: Record<string, unknown>[]): Promise<number> {
  await getDb();
  for (const row of rows) {
    runSql('INSERT INTO records (import_id, row_data) VALUES (?, ?)', [importId, JSON.stringify(row)]);
  }
  saveToFile();
  return rows.length;
}

export async function queryRecords(options: {
  limit?: number;
  offset?: number;
  filters?: { field: string; operator: string; value: string | number }[];
  sortBy?: string;
  sortDir?: 'ASC' | 'DESC';
}): Promise<{ rows: unknown[]; total: number }> {
  await getDb();
  const { limit = 100, offset = 0, filters = [], sortBy, sortDir = 'ASC' } = options;

  let whereClause = '';
  const params: unknown[] = [];

  if (filters.length > 0) {
    const conditions = filters.map((f) => {
      params.push(f.value);
      return `json_extract(row_data, '$.${f.field}') ${f.operator} ?`;
    });
    whereClause = `WHERE ${conditions.join(' AND ')}`;
  }

  const orderClause = sortBy
    ? `ORDER BY json_extract(row_data, '$.${sortBy}') ${sortDir}`
    : 'ORDER BY id';

  const countResult = queryOne(
    `SELECT COUNT(*) as total FROM records ${whereClause}`,
    params
  ) as { total: number };

  const rows = queryAll(
    `SELECT * FROM records ${whereClause} ${orderClause} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    rows: rows.map((r: any) => ({ ...r, row_data: JSON.parse(r.row_data) })),
    total: countResult.total,
  };
}

export async function countRecords(): Promise<number> {
  await getDb();
  return (queryOne('SELECT COUNT(*) as count FROM records') as { count: number }).count;
}

export async function updateRecord(id: number, rowData: Record<string, unknown>): Promise<void> {
  await getDb();
  runSql("UPDATE records SET row_data = ?, updated_at = datetime('now') WHERE id = ?", [JSON.stringify(rowData), id]);
  saveToFile();
}

export async function deleteRecord(id: number): Promise<void> {
  await getDb();
  runSql('DELETE FROM records WHERE id = ?', [id]);
  saveToFile();
}

export function closeDb(): void {
  if (db) {
    saveToFile();
    db.close();
    db = undefined as unknown as SqlJsDatabase;
  }
}
