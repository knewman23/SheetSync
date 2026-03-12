import * as db from './database';

export interface DuplicateCandidate {
  incomingRow: Record<string, unknown>;
  incomingIndex: number;
  existingRecord: {
    id: number;
    import_id: number;
    row_data: Record<string, unknown>;
  };
  matchedFields: string[];
  similarity: number;
}

/**
 * Check incoming rows against existing records for potential duplicates.
 * Uses exact matching on dimension/date fields to find candidates.
 */
export async function findDuplicates(
  incomingRows: Record<string, unknown>[],
  keyFields: string[]
): Promise<DuplicateCandidate[]> {
  if (keyFields.length === 0 || incomingRows.length === 0) return [];

  const { rows: allRecords } = await db.queryRecords({ limit: 999999, offset: 0 });
  const duplicates: DuplicateCandidate[] = [];

  for (let i = 0; i < incomingRows.length; i++) {
    const incoming = incomingRows[i];

    for (const existing of allRecords as any[]) {
      const rowData = existing.row_data;
      const matchedFields: string[] = [];

      for (const key of keyFields) {
        const inVal = normalize(incoming[key]);
        const exVal = normalize(rowData[key]);
        if (inVal !== '' && exVal !== '' && inVal === exVal) {
          matchedFields.push(key);
        }
      }

      if (matchedFields.length === keyFields.length && matchedFields.length > 0) {
        // All key fields match — this is a duplicate
        const totalFields = new Set([...Object.keys(incoming), ...Object.keys(rowData)]).size;
        const allMatched = Object.keys(incoming).filter(
          (k) => normalize(incoming[k]) === normalize(rowData[k])
        ).length;

        duplicates.push({
          incomingRow: incoming,
          incomingIndex: i,
          existingRecord: {
            id: existing.id,
            import_id: existing.import_id,
            row_data: rowData,
          },
          matchedFields,
          similarity: totalFields > 0 ? allMatched / totalFields : 0,
        });
        break; // Only report first match per incoming row
      }
    }
  }

  return duplicates;
}

function normalize(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim().toLowerCase();
}
