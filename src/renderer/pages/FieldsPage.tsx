import React, { useEffect, useState } from 'react';
import type { Field } from '../../shared/types';

export default function FieldsPage() {
  const [fields, setFields] = useState<Field[]>([]);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<Field['type']>('dimension');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<Field['type']>('dimension');

  const loadFields = async () => {
    setFields(await window.api.listFields());
  };

  useEffect(() => {
    loadFields();
  }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await window.api.createField({ name: newName.trim(), type: newType });
    setNewName('');
    loadFields();
  };

  const handleUpdate = async (id: number) => {
    await window.api.updateField({ id, updates: { name: editName, type: editType } });
    setEditingId(null);
    loadFields();
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete field "${name}"? This will remove it from future queries.`)) return;
    await window.api.deleteField(id);
    loadFields();
  };

  const startEdit = (field: Field) => {
    setEditingId(field.id);
    setEditName(field.name);
    setEditType(field.type);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Manage Fields</h2>

      <div className="mb-6 flex gap-2 items-end">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Field Name</label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder="e.g. Revenue"
            className="border rounded px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Type</label>
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as Field['type'])}
            className="border rounded px-3 py-2 text-sm"
          >
            <option value="dimension">Dimension</option>
            <option value="metric">Metric</option>
            <option value="date">Date</option>
          </select>
        </div>
        <button
          onClick={handleCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          Add Field
        </button>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Created</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field) => (
              <tr key={field.id} className="border-b border-gray-100">
                {editingId === field.id ? (
                  <>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="border rounded px-2 py-1 text-sm w-full"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as Field['type'])}
                        className="border rounded px-2 py-1 text-sm"
                      >
                        <option value="dimension">Dimension</option>
                        <option value="metric">Metric</option>
                        <option value="date">Date</option>
                      </select>
                    </td>
                    <td className="px-4 py-2 text-gray-400">{field.created_at}</td>
                    <td className="px-4 py-2 text-right space-x-2">
                      <button
                        onClick={() => handleUpdate(field.id)}
                        className="text-green-600 hover:text-green-800 text-xs"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="text-gray-500 hover:text-gray-700 text-xs"
                      >
                        Cancel
                      </button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-4 py-2 font-medium">{field.name}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          field.type === 'metric'
                            ? 'bg-blue-100 text-blue-700'
                            : field.type === 'date'
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {field.type}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-400 text-xs">{field.created_at}</td>
                    <td className="px-4 py-2 text-right space-x-2">
                      <button
                        onClick={() => startEdit(field)}
                        className="text-blue-600 hover:text-blue-800 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(field.id, field.name)}
                        className="text-red-600 hover:text-red-800 text-xs"
                      >
                        Delete
                      </button>
                    </td>
                  </>
                )}
              </tr>
            ))}
            {fields.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  No fields yet. Fields are created automatically during import, or add them manually above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
