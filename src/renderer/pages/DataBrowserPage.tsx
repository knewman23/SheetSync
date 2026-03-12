import React, { useEffect, useState, useCallback } from 'react';
import type { Field } from '../../shared/types';

interface RecordRow {
  id: number;
  import_id: number;
  row_data: Record<string, string | number | null>;
  created_at: string;
}

export default function DataBrowserPage() {
  const [fields, setFields] = useState<Field[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [sortBy, setSortBy] = useState<string | undefined>();
  const [sortDir, setSortDir] = useState<'ASC' | 'DESC'>('ASC');
  const pageSize = 50;

  const loadData = useCallback(async () => {
    const [fieldList, result] = await Promise.all([
      window.api.listFields(),
      window.api.queryRecords({
        limit: pageSize,
        offset: page * pageSize,
        sortBy,
        sortDir,
      }),
    ]);
    setFields(fieldList);
    setRecords(result.rows);
    setTotal(result.total);
  }, [page, sortBy, sortDir]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSort = (fieldName: string) => {
    if (sortBy === fieldName) {
      setSortDir((d) => (d === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(fieldName);
      setSortDir('ASC');
    }
    setPage(0);
  };

  const handleExport = async (format: 'xlsx' | 'csv') => {
    const path = await window.api.exportData({ format });
    if (path) alert(`Exported to: ${path}`);
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Data Browser</h2>
          <p className="text-sm text-gray-500">{total} records</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('xlsx')}
            className="bg-white border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
          >
            Export XLSX
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="bg-white border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      {fields.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          No data yet. Import a spreadsheet to get started.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {fields.map((field) => (
                    <th
                      key={field.id}
                      onClick={() => handleSort(field.name)}
                      className="px-4 py-3 text-left font-medium text-gray-600 cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                    >
                      {field.name}
                      {sortBy === field.name && (
                        <span className="ml-1">{sortDir === 'ASC' ? '↑' : '↓'}</span>
                      )}
                      <span className="ml-1 text-xs text-gray-400">({field.type})</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id} className="border-b border-gray-100 hover:bg-blue-50">
                    {fields.map((field) => (
                      <td key={field.id} className="px-4 py-2 whitespace-nowrap">
                        {record.row_data[field.name] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 border rounded text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-gray-500">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 border rounded text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
