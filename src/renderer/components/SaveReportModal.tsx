import React, { useState } from 'react';

type ExportFormat = 'xlsx' | 'xls' | 'csv' | 'tsv';

interface Column {
  name: string;
  included: boolean;
}

interface Props {
  availableColumns: string[];
  onSave: (format: ExportFormat, selectedColumns: string[]) => void;
  onClose: () => void;
  saving: boolean;
}

const formatOptions: { value: ExportFormat; label: string; description: string }[] = [
  { value: 'xlsx', label: 'Excel (.xlsx)', description: 'Modern Excel format — best for sharing' },
  { value: 'xls', label: 'Excel 97-2003 (.xls)', description: 'Legacy Excel — wider compatibility' },
  { value: 'csv', label: 'CSV (.csv)', description: 'Comma-separated — universal plain text' },
  { value: 'tsv', label: 'TSV (.tsv)', description: 'Tab-separated — good for pasting into spreadsheets' },
];

export default function SaveReportModal({ availableColumns, onSave, onClose, saving }: Props) {
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [columns, setColumns] = useState<Column[]>(
    availableColumns.map((name) => ({ name, included: true }))
  );

  const selectedCount = columns.filter((c) => c.included).length;

  const toggleColumn = (index: number) => {
    setColumns((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], included: !next[index].included };
      return next;
    });
  };

  const selectAll = () => setColumns((prev) => prev.map((c) => ({ ...c, included: true })));
  const selectNone = () => setColumns((prev) => prev.map((c) => ({ ...c, included: false })));

  const handleSave = () => {
    const selected = columns.filter((c) => c.included).map((c) => c.name);
    if (selected.length === 0) return;
    onSave(format, selected);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Save Report</h3>
          <p className="text-sm text-gray-500 mt-1">Choose a format and select which columns to include</p>
        </div>

        <div className="px-6 py-4 space-y-5">
          {/* Format Selection */}
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase block mb-2">Format</label>
            <div className="grid grid-cols-2 gap-2">
              {formatOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFormat(opt.value)}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                    format === opt.value
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{opt.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Column Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-500 uppercase">
                Columns ({selectedCount} of {columns.length})
              </label>
              <div className="flex gap-2">
                <button
                  onClick={selectAll}
                  className="text-xs text-blue-500 hover:text-blue-700"
                >
                  Select All
                </button>
                <button
                  onClick={selectNone}
                  className="text-xs text-gray-400 hover:text-gray-600"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
              {columns.map((col, i) => (
                <label
                  key={col.name}
                  className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${
                    i < columns.length - 1 ? 'border-b border-gray-100' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={col.included}
                    onChange={() => toggleColumn(i)}
                    className="rounded"
                  />
                  <span className={`text-sm ${col.included ? 'text-gray-700' : 'text-gray-400'}`}>
                    {col.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || selectedCount === 0}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : `Save as ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}
