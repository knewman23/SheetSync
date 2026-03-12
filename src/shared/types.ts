export interface Field {
  id: number;
  name: string;
  type: 'dimension' | 'metric' | 'date';
  format?: string;
  created_at: string;
  updated_at: string;
}

export interface Import {
  id: number;
  filename: string;
  imported_at: string;
  row_count: number;
}

export interface FieldMapping {
  id: number;
  import_id: number;
  source_column: string;
  field_id: number;
}

export interface Record {
  id: number;
  import_id: number;
  row_data: { [field_name: string]: string | number | null };
  created_at: string;
  updated_at: string;
}

export interface ColumnMapping {
  sourceColumn: string;
  targetField: Field | null;
  newFieldName?: string;
  newFieldType?: Field['type'];
  skip: boolean;
}

export interface DuplicateMatch {
  incoming: { [key: string]: string | number | null };
  existing: Record;
  similarity: number;
}

export type IpcChannels =
  | 'file:open'
  | 'file:parse-preview'
  | 'import:execute'
  | 'import:list'
  | 'fields:list'
  | 'fields:create'
  | 'fields:update'
  | 'fields:delete'
  | 'records:query'
  | 'records:count'
  | 'records:add'
  | 'records:update'
  | 'records:delete'
  | 'duplicates:check'
  | 'export:execute';
