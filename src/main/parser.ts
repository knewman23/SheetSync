import * as XLSX from 'xlsx';

export interface ParsedSheet {
  sheetName: string;
  headers: string[];
  rows: Record<string, string | number | null>[];
  totalRows: number;
}

export function parseFile(filePath: string, previewLimit?: number): ParsedSheet[] {
  const workbook = XLSX.readFile(filePath, { cellDates: true });
  const sheets: ParsedSheet[] = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: null,
      raw: false,
    });

    if (jsonData.length === 0) continue;

    const headers = Object.keys(jsonData[0]);
    const rows = (previewLimit ? jsonData.slice(0, previewLimit) : jsonData).map((row) => {
      const cleaned: Record<string, string | number | null> = {};
      for (const key of headers) {
        const val = row[key];
        if (val === null || val === undefined) {
          cleaned[key] = null;
        } else if (typeof val === 'number') {
          cleaned[key] = val;
        } else {
          const str = String(val).trim();
          const num = Number(str);
          cleaned[key] = str !== '' && !isNaN(num) && str === String(num) ? num : str;
        }
      }
      return cleaned;
    });

    sheets.push({
      sheetName,
      headers,
      rows,
      totalRows: jsonData.length,
    });
  }

  return sheets;
}
