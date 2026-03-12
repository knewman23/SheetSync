import React, { useEffect, useState, useMemo, useCallback } from 'react';
import type { Field } from '../../shared/types';
import SaveReportModal from '../components/SaveReportModal';

interface RecordRow {
  id: number;
  row_data: Record<string, string | number | null>;
}

interface AggregatedRow {
  groupKey: string;
  groupValue: string | number | null;
  metrics: Record<string, { sum: number; count: number; avg: number; min: number; max: number }>;
}

type Aggregation = 'sum' | 'avg' | 'count' | 'min' | 'max';

export default function ReportsPage() {
  const [fields, setFields] = useState<Field[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [groupByField, setGroupByField] = useState<string>('');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([]);
  const [aggregation, setAggregation] = useState<Aggregation>('sum');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([window.api.listFields(), window.api.queryRecords({ limit: 999999, offset: 0 })]).then(
      ([f, r]) => {
        setFields(f);
        setRecords(r.rows as RecordRow[]);

        const dims = f.filter((field: Field) => field.type === 'dimension' || field.type === 'date');
        const mets = f.filter((field: Field) => field.type === 'metric');

        if (dims.length > 0 && !groupByField) setGroupByField(dims[0].name);
        if (mets.length > 0 && selectedMetrics.length === 0) setSelectedMetrics([mets[0].name]);
      }
    );
  }, []);

  const dimensionFields = fields.filter((f) => f.type === 'dimension' || f.type === 'date');
  const metricFields = fields.filter((f) => f.type === 'metric');

  const aggregatedData = useMemo((): AggregatedRow[] => {
    if (!groupByField || selectedMetrics.length === 0) return [];

    const groups = new Map<string, Record<string, number[]>>();

    for (const record of records) {
      const groupVal = String(record.row_data[groupByField] ?? 'N/A');

      if (!groups.has(groupVal)) {
        groups.set(groupVal, {});
      }
      const group = groups.get(groupVal)!;

      for (const metric of selectedMetrics) {
        if (!group[metric]) group[metric] = [];
        const val = record.row_data[metric];
        if (val !== null && val !== undefined && !isNaN(Number(val))) {
          group[metric].push(Number(val));
        }
      }
    }

    return Array.from(groups.entries()).map(([key, metricData]) => ({
      groupKey: groupByField,
      groupValue: key,
      metrics: Object.fromEntries(
        selectedMetrics.map((m) => {
          const values = metricData[m] || [];
          const sum = values.reduce((a, b) => a + b, 0);
          return [
            m,
            {
              sum,
              count: values.length,
              avg: values.length > 0 ? sum / values.length : 0,
              min: values.length > 0 ? Math.min(...values) : 0,
              max: values.length > 0 ? Math.max(...values) : 0,
            },
          ];
        })
      ),
    }));
  }, [records, groupByField, selectedMetrics]);

  const sortedData = useMemo(() => {
    return [...aggregatedData].sort((a, b) => {
      const aVal = a.metrics[selectedMetrics[0]]?.[aggregation] ?? 0;
      const bVal = b.metrics[selectedMetrics[0]]?.[aggregation] ?? 0;
      return bVal - aVal;
    });
  }, [aggregatedData, selectedMetrics, aggregation]);

  const maxValue = useMemo(() => {
    let max = 0;
    for (const row of aggregatedData) {
      for (const m of selectedMetrics) {
        const val = row.metrics[m]?.[aggregation] ?? 0;
        if (val > max) max = val;
      }
    }
    return max || 1;
  }, [aggregatedData, selectedMetrics, aggregation]);

  // Build export-ready flat rows from the aggregated data
  const exportableRows = useMemo((): Record<string, unknown>[] => {
    return sortedData.map((row) => {
      const flat: Record<string, unknown> = { [groupByField]: row.groupValue };
      for (const m of selectedMetrics) {
        flat[`${m} (${aggregation})`] = row.metrics[m]?.[aggregation] ?? 0;
      }
      flat['Count'] = row.metrics[selectedMetrics[0]]?.count ?? 0;
      // Also include all aggregations for each metric so user can pick
      for (const m of selectedMetrics) {
        flat[`${m} (sum)`] = row.metrics[m]?.sum ?? 0;
        flat[`${m} (avg)`] = Number((row.metrics[m]?.avg ?? 0).toFixed(2));
        flat[`${m} (count)`] = row.metrics[m]?.count ?? 0;
        flat[`${m} (min)`] = row.metrics[m]?.min ?? 0;
        flat[`${m} (max)`] = row.metrics[m]?.max ?? 0;
      }
      return flat;
    });
  }, [sortedData, groupByField, selectedMetrics, aggregation]);

  // All available columns for export
  const exportableColumns = useMemo((): string[] => {
    if (exportableRows.length === 0) return [];
    return Object.keys(exportableRows[0]);
  }, [exportableRows]);

  const toggleMetric = (name: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(name) ? prev.filter((m) => m !== name) : [...prev, name]
    );
  };

  const handleSaveReport = useCallback(
    async (format: 'xlsx' | 'xls' | 'csv' | 'tsv', selectedColumns: string[]) => {
      setSaving(true);
      try {
        const filePath = await window.api.exportReport({
          format,
          rows: exportableRows,
          columns: selectedColumns,
          sheetName: `${groupByField} Report`,
        });
        if (filePath) {
          setShowSaveModal(false);
          alert(`Report saved to: ${filePath}`);
        }
      } catch (err) {
        alert(`Failed to save report: ${err}`);
      } finally {
        setSaving(false);
      }
    },
    [exportableRows, groupByField]
  );

  if (fields.length === 0) {
    return (
      <div>
        <h2 className="text-2xl font-bold mb-6">Reports</h2>
        <div className="text-center py-16 text-gray-400">
          No data yet. Import a spreadsheet to get started.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Reports</h2>
        {aggregatedData.length > 0 && (
          <button
            onClick={() => setShowSaveModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            Save Report
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
        <div className="flex flex-wrap gap-6">
          <div>
            <label className="text-xs text-gray-500 block mb-1">Group By</label>
            <select
              value={groupByField}
              onChange={(e) => setGroupByField(e.target.value)}
              className="border rounded px-3 py-2 text-sm"
            >
              {dimensionFields.map((f) => (
                <option key={f.id} value={f.name}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-500 block mb-1">Aggregation</label>
            <select
              value={aggregation}
              onChange={(e) => setAggregation(e.target.value as Aggregation)}
              className="border rounded px-3 py-2 text-sm"
            >
              <option value="sum">Sum</option>
              <option value="avg">Average</option>
              <option value="count">Count</option>
              <option value="min">Min</option>
              <option value="max">Max</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-500 block mb-1">Metrics</label>
            <div className="flex flex-wrap gap-2">
              {metricFields.map((f) => (
                <button
                  key={f.id}
                  onClick={() => toggleMetric(f.name)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedMetrics.includes(f.name)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <SummaryCard label="Total Records" value={records.length} />
        <SummaryCard label="Groups" value={aggregatedData.length} />
        {selectedMetrics.slice(0, 2).map((m) => {
          const total = aggregatedData.reduce((sum, row) => sum + (row.metrics[m]?.sum ?? 0), 0);
          return <SummaryCard key={m} label={`Total ${m}`} value={formatNumber(total)} />;
        })}
      </div>

      {/* Bar Chart */}
      {sortedData.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h3 className="text-sm font-medium text-gray-500 mb-4">
            {selectedMetrics.join(', ')} by {groupByField} ({aggregation})
          </h3>
          <div className="space-y-2">
            {sortedData.slice(0, 25).map((row, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-32 text-sm text-right text-gray-600 truncate" title={String(row.groupValue)}>
                  {row.groupValue}
                </div>
                <div className="flex-1 flex gap-1">
                  {selectedMetrics.map((m, mi) => {
                    const val = row.metrics[m]?.[aggregation] ?? 0;
                    const pct = (val / maxValue) * 100;
                    const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500'];
                    return (
                      <div
                        key={m}
                        className={`h-6 rounded ${colors[mi % colors.length]} transition-all`}
                        style={{ width: `${Math.max(pct, 0.5)}%` }}
                        title={`${m}: ${formatNumber(val)}`}
                      />
                    );
                  })}
                </div>
                <div className="w-24 text-sm text-gray-500 text-right">
                  {formatNumber(row.metrics[selectedMetrics[0]]?.[aggregation] ?? 0)}
                </div>
              </div>
            ))}
          </div>
          {selectedMetrics.length > 1 && (
            <div className="flex gap-4 mt-4 pt-3 border-t border-gray-100">
              {selectedMetrics.map((m, mi) => {
                const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500'];
                return (
                  <div key={m} className="flex items-center gap-1.5 text-xs text-gray-500">
                    <div className={`w-3 h-3 rounded ${colors[mi % colors.length]}`} />
                    {m}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Data Table */}
      {sortedData.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">{groupByField}</th>
                {selectedMetrics.map((m) => (
                  <th key={m} className="px-4 py-3 text-right font-medium text-gray-600">
                    {m} ({aggregation})
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-medium text-gray-600">Count</th>
              </tr>
            </thead>
            <tbody>
              {sortedData.map((row, i) => (
                <tr key={i} className="border-b border-gray-100 hover:bg-blue-50">
                  <td className="px-4 py-2 font-medium">{row.groupValue}</td>
                  {selectedMetrics.map((m) => (
                    <td key={m} className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(row.metrics[m]?.[aggregation] ?? 0)}
                    </td>
                  ))}
                  <td className="px-4 py-2 text-right tabular-nums text-gray-500">
                    {row.metrics[selectedMetrics[0]]?.count ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Save Report Modal */}
      {showSaveModal && (
        <SaveReportModal
          availableColumns={exportableColumns}
          onSave={handleSaveReport}
          onClose={() => setShowSaveModal(false)}
          saving={saving}
        />
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}

function formatNumber(n: number): string {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}
