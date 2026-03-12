import React, { useEffect, useState } from 'react';
import type { Field, ColumnMapping } from '../../shared/types';
import type { ParsedSheet } from '../../main/parser';

interface Props {
  sheet: ParsedSheet;
  mappings: ColumnMapping[];
  onMappingsChange: (mappings: ColumnMapping[]) => void;
}

export default function ColumnMapper({ sheet, mappings, onMappingsChange }: Props) {
  const [fields, setFields] = useState<Field[]>([]);

  useEffect(() => {
    window.api.listFields().then(setFields);
  }, []);

  const updateMapping = (index: number, updates: Partial<ColumnMapping>) => {
    const next = [...mappings];
    next[index] = { ...next[index], ...updates };
    onMappingsChange(next);
  };

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 uppercase px-3 py-2">
        <div className="col-span-3">Source Column</div>
        <div className="col-span-2">Sample Data</div>
        <div className="col-span-3">Map To</div>
        <div className="col-span-2">Type</div>
        <div className="col-span-2">Action</div>
      </div>

      {mappings.map((mapping, i) => {
        const sampleValues = sheet.rows
          .slice(0, 3)
          .map((r) => r[mapping.sourceColumn])
          .filter((v) => v !== null);

        return (
          <div
            key={mapping.sourceColumn}
            className={`grid grid-cols-12 gap-2 items-center px-3 py-2 rounded-lg ${
              mapping.skip ? 'opacity-40 bg-gray-50' : 'bg-white border border-gray-200'
            }`}
          >
            <div className="col-span-3 font-medium text-sm truncate" title={mapping.sourceColumn}>
              {mapping.sourceColumn}
            </div>

            <div className="col-span-2 text-xs text-gray-500 truncate" title={sampleValues.join(', ')}>
              {sampleValues.join(', ')}
            </div>

            <div className="col-span-3">
              {!mapping.skip && (
                <select
                  value={mapping.targetField?.id ?? '__new__'}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__new__') {
                      updateMapping(i, {
                        targetField: null,
                        newFieldName: mapping.newFieldName || mapping.sourceColumn,
                        newFieldType: mapping.newFieldType || 'dimension',
                      });
                    } else {
                      const field = fields.find((f) => f.id === Number(val));
                      updateMapping(i, {
                        targetField: field || null,
                        newFieldName: undefined,
                        newFieldType: undefined,
                      });
                    }
                  }}
                  className="w-full border rounded px-2 py-1 text-sm"
                >
                  <option value="__new__">+ Create New Field</option>
                  {fields.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="col-span-2">
              {!mapping.skip && !mapping.targetField && (
                <div className="space-y-1">
                  <input
                    type="text"
                    value={mapping.newFieldName || ''}
                    onChange={(e) => updateMapping(i, { newFieldName: e.target.value })}
                    placeholder="Field name"
                    className="w-full border rounded px-2 py-1 text-sm"
                  />
                  <select
                    value={mapping.newFieldType || 'dimension'}
                    onChange={(e) =>
                      updateMapping(i, {
                        newFieldType: e.target.value as Field['type'],
                      })
                    }
                    className="w-full border rounded px-2 py-1 text-sm"
                  >
                    <option value="dimension">Dimension</option>
                    <option value="metric">Metric</option>
                    <option value="date">Date</option>
                  </select>
                </div>
              )}
            </div>

            <div className="col-span-2">
              <button
                onClick={() => updateMapping(i, { skip: !mapping.skip })}
                className={`text-xs px-2 py-1 rounded ${
                  mapping.skip
                    ? 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                    : 'bg-red-50 text-red-600 hover:bg-red-100'
                }`}
              >
                {mapping.skip ? 'Include' : 'Skip'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
