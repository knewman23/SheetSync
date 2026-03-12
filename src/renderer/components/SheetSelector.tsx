import React, { useState, useMemo } from 'react';
import type { ParsedSheet } from '../../main/parser';

interface Props {
  sheets: ParsedSheet[];
  selectedIndices: Set<number>;
  onSelectionChange: (indices: Set<number>) => void;
}

export default function SheetSelector({ sheets, selectedIndices, onSelectionChange }: Props) {
  const [filter, setFilter] = useState('');
  const [showPreview, setShowPreview] = useState<number | null>(null);

  const filteredSheets = useMemo(() => {
    if (!filter.trim()) return sheets.map((s, i) => ({ sheet: s, index: i }));
    const lower = filter.toLowerCase();
    return sheets
      .map((s, i) => ({ sheet: s, index: i }))
      .filter(({ sheet }) => sheet.sheetName.toLowerCase().includes(lower));
  }, [sheets, filter]);

  const allFilteredSelected = filteredSheets.every(({ index }) => selectedIndices.has(index));

  const toggleAll = () => {
    const next = new Set(selectedIndices);
    if (allFilteredSelected) {
      filteredSheets.forEach(({ index }) => next.delete(index));
    } else {
      filteredSheets.forEach(({ index }) => next.add(index));
    }
    onSelectionChange(next);
  };

  const toggle = (index: number) => {
    const next = new Set(selectedIndices);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
    }
    onSelectionChange(next);
  };

  // Check if all sheets have the same columns
  const allSameStructure = useMemo(() => {
    if (sheets.length <= 1) return true;
    const firstHeaders = JSON.stringify(sheets[0].headers);
    return sheets.every((s) => JSON.stringify(s.headers) === firstHeaders);
  }, [sheets]);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-medium text-gray-700">
            {sheets.length} sheet{sheets.length !== 1 ? 's' : ''} found
          </h3>
          {allSameStructure && sheets.length > 1 && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
              All sheets have the same columns
            </span>
          )}
          {!allSameStructure && sheets.length > 1 && (
            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
              Sheets have different columns
            </span>
          )}
        </div>
        <span className="text-sm text-gray-500">
          {selectedIndices.size} selected ({filteredSheets.reduce(
            (sum, { index }) => sum + (selectedIndices.has(index) ? sheets[index].totalRows : 0), 0
          )} rows)
        </span>
      </div>

      {sheets.length > 10 && (
        <div className="mb-3 flex gap-2">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter sheets by name..."
            className="flex-1 border rounded px-3 py-1.5 text-sm"
          />
        </div>
      )}

      <div className="border border-gray-200 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
        <div className="sticky top-0 bg-gray-50 border-b border-gray-200 px-3 py-2 flex items-center gap-2">
          <input
            type="checkbox"
            checked={allFilteredSelected && filteredSheets.length > 0}
            onChange={toggleAll}
            className="rounded"
          />
          <span className="text-xs font-medium text-gray-500 uppercase">
            {filter ? `Select all matching (${filteredSheets.length})` : 'Select all'}
          </span>
        </div>

        {filteredSheets.map(({ sheet, index }) => (
          <div key={index}>
            <div
              className={`flex items-center gap-3 px-3 py-2 border-b border-gray-100 hover:bg-blue-50 cursor-pointer ${
                selectedIndices.has(index) ? 'bg-blue-50/50' : ''
              }`}
              onClick={() => toggle(index)}
            >
              <input
                type="checkbox"
                checked={selectedIndices.has(index)}
                onChange={() => toggle(index)}
                className="rounded"
              />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium truncate block">{sheet.sheetName}</span>
              </div>
              <span className="text-xs text-gray-400">
                {sheet.totalRows} rows, {sheet.headers.length} cols
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPreview(showPreview === index ? null : index);
                }}
                className="text-xs text-blue-500 hover:text-blue-700"
              >
                {showPreview === index ? 'Hide' : 'Preview'}
              </button>
            </div>

            {showPreview === index && (
              <div className="px-6 py-2 bg-gray-50 border-b border-gray-200 text-xs">
                <div className="mb-1 text-gray-500">
                  Columns: {sheet.headers.join(', ')}
                </div>
                {sheet.rows.length > 0 && (
                  <div className="text-gray-400">
                    Sample: {Object.entries(sheet.rows[0]).slice(0, 4).map(([k, v]) => `${k}=${v}`).join(', ')}
                    {Object.keys(sheet.rows[0]).length > 4 ? '...' : ''}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
