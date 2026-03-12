import React, { useEffect, useState, useCallback } from 'react';
import type { Field, Import } from '../../shared/types';

export default function DataEntryPage() {
  const [fields, setFields] = useState<Field[]>([]);
  const [imports, setImports] = useState<Import[]>([]);
  const [selectedImportId, setSelectedImportId] = useState<number | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    Promise.all([window.api.listFields(), window.api.listImports()]).then(
      ([f, i]) => {
        setFields(f);
        setImports(i);
        if (i.length > 0) setSelectedImportId(i[0].id);
      }
    );
  }, []);

  const handleChange = (fieldName: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handleSave = useCallback(async () => {
    if (!selectedImportId) {
      alert('Please select an import batch to add this record to.');
      return;
    }

    setSaving(true);
    try {
      // Convert metric fields to numbers where possible
      const rowData: Record<string, unknown> = {};
      for (const field of fields) {
        const val = formData[field.name];
        if (val === undefined || val === '') {
          rowData[field.name] = null;
        } else if (field.type === 'metric') {
          const num = Number(val);
          rowData[field.name] = isNaN(num) ? val : num;
        } else {
          rowData[field.name] = val;
        }
      }

      await window.api.addRecord({ importId: selectedImportId, rowData });
      setSavedCount((c) => c + 1);
      setFormData({});
    } catch (err) {
      alert(`Failed to save: ${err}`);
    } finally {
      setSaving(false);
    }
  }, [fields, formData, selectedImportId]);

  if (fields.length === 0) {
    return (
      <div>
        <h2 className="text-2xl font-bold mb-6">Manual Data Entry</h2>
        <div className="text-center py-16 text-gray-400">
          No fields defined yet. Import a spreadsheet first or create fields in the Fields page.
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Manual Data Entry</h2>

      <div className="mb-6">
        <label className="text-sm text-gray-500 block mb-1">Add to Import Batch</label>
        <select
          value={selectedImportId ?? ''}
          onChange={(e) => setSelectedImportId(Number(e.target.value))}
          className="border rounded px-3 py-2 text-sm w-64"
        >
          {imports.map((imp) => (
            <option key={imp.id} value={imp.id}>
              {imp.filename} ({imp.row_count} rows)
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6 max-w-2xl">
        <div className="grid grid-cols-2 gap-4">
          {fields.map((field) => (
            <div key={field.id}>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                {field.name}
                <span
                  className={`ml-2 text-xs px-1.5 py-0.5 rounded ${
                    field.type === 'metric'
                      ? 'bg-blue-100 text-blue-600'
                      : field.type === 'date'
                        ? 'bg-purple-100 text-purple-600'
                        : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {field.type}
                </span>
              </label>
              <input
                type={field.type === 'date' ? 'date' : field.type === 'metric' ? 'number' : 'text'}
                value={formData[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                placeholder={`Enter ${field.name.toLowerCase()}`}
                className="w-full border rounded px-3 py-2 text-sm"
                step={field.type === 'metric' ? 'any' : undefined}
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : 'Save Record'}
          </button>
          <button
            onClick={() => setFormData({})}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Clear Form
          </button>
          {savedCount > 0 && (
            <span className="text-sm text-green-600">
              {savedCount} record{savedCount !== 1 ? 's' : ''} saved this session
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
