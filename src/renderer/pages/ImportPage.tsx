import React, { useState, useCallback } from 'react';
import type { Field, ColumnMapping } from '../../shared/types';
import type { ParsedSheet } from '../../main/parser';
import ColumnMapper from '../components/ColumnMapper';
import DuplicateReview from '../components/DuplicateReview';
import SheetSelector from '../components/SheetSelector';

type Step = 'select' | 'sheets' | 'map' | 'review' | 'done';
type Resolution = 'skip' | 'overwrite' | 'keep_both';

interface DuplicateCandidate {
  incomingRow: Record<string, unknown>;
  incomingIndex: number;
  existingRecord: { id: number; import_id: number; row_data: Record<string, unknown> };
  matchedFields: string[];
  similarity: number;
}

interface ImportResult {
  totalRows: number;
  sheetCount: number;
}

export default function ImportPage() {
  const [step, setStep] = useState<Step>('select');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [selectedSheets, setSelectedSheets] = useState<Set<number>>(new Set());
  const [mappingSheetIndex, setMappingSheetIndex] = useState(0);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [importing, setImporting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([]);
  const [resolutions, setResolutions] = useState<Map<number, Resolution>>(new Map());
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileSelect = useCallback(async () => {
    const paths = await window.api.openFiles();
    if (!paths || paths.length === 0) return;

    const file = paths[0];
    setFilePath(file);
    const parsed = await window.api.parsePreview(file);
    setSheets(parsed);

    if (parsed.length === 0) {
      alert('No data found in this file.');
      return;
    }

    if (parsed.length === 1) {
      // Single sheet — skip sheet selection, go straight to mapping
      setSelectedSheets(new Set([0]));
      setMappingSheetIndex(0);
      initMappings(parsed[0]);
      setStep('map');
    } else {
      // Multiple sheets — show sheet selector
      setSelectedSheets(new Set(parsed.map((_, i) => i)));
      setStep('sheets');
    }
  }, []);

  const initMappings = async (sheet: ParsedSheet) => {
    const fields: Field[] = await window.api.listFields();
    const initialMappings: ColumnMapping[] = sheet.headers.map((header) => {
      const match = fields.find(
        (f) => f.name.toLowerCase() === header.toLowerCase()
      );
      return {
        sourceColumn: header,
        targetField: match || null,
        newFieldName: match ? undefined : header,
        newFieldType: match ? undefined : guessFieldType(header, sheet.rows.map((r) => r[header])),
        skip: false,
      };
    });
    setMappings(initialMappings);
  };

  const handleSheetsConfirmed = async () => {
    if (selectedSheets.size === 0) return;

    // Use the first selected sheet for column mapping
    const firstIndex = Math.min(...selectedSheets);
    setMappingSheetIndex(firstIndex);
    await initMappings(sheets[firstIndex]);
    setStep('map');
  };

  const handleCheckDuplicates = useCallback(async () => {
    if (!filePath) return;
    setChecking(true);

    try {
      const fields: Field[] = await window.api.listFields();
      const activeMappings = mappings.filter((m) => !m.skip);

      const keyFields: string[] = [];
      for (const m of activeMappings) {
        const targetName = m.targetField?.name || m.newFieldName;
        const targetType = m.targetField?.type || m.newFieldType;
        if (targetName && (targetType === 'dimension' || targetType === 'date')) {
          keyFields.push(targetName);
        }
      }

      if (keyFields.length === 0) {
        await handleImport();
        return;
      }

      // Check duplicates using the first selected sheet's preview
      const sheet = sheets[mappingSheetIndex];
      const transformedRows = sheet.rows.map((row) => {
        const transformed: Record<string, unknown> = {};
        for (const m of activeMappings) {
          const targetName = m.targetField?.name || m.newFieldName;
          if (targetName) transformed[targetName] = row[m.sourceColumn];
        }
        return transformed;
      });

      const dups = await window.api.checkDuplicates({ rows: transformedRows, keyFields });

      if (dups.length > 0) {
        setDuplicates(dups);
        const defaultResolutions = new Map<number, Resolution>();
        dups.forEach((d: DuplicateCandidate) => defaultResolutions.set(d.incomingIndex, 'skip'));
        setResolutions(defaultResolutions);
        setStep('review');
      } else {
        await handleImport();
      }
    } catch (err) {
      alert(`Duplicate check failed: ${err}`);
    } finally {
      setChecking(false);
    }
  }, [filePath, sheets, mappingSheetIndex, mappings, selectedSheets]);

  const handleImport = useCallback(async () => {
    if (!filePath) return;
    setImporting(true);
    try {
      let totalRows = 0;

      // Import each selected sheet
      for (const sheetIndex of Array.from(selectedSheets).sort()) {
        const res = await window.api.executeImport({
          filePath,
          sheetIndex,
          mappings,
        });
        totalRows += res.rowCount;
      }

      // Handle duplicate resolutions
      for (const dup of duplicates) {
        const resolution = resolutions.get(dup.incomingIndex);
        if (resolution === 'overwrite') {
          await window.api.updateRecord({
            id: dup.existingRecord.id,
            rowData: dup.incomingRow as Record<string, unknown>,
          });
        }
      }

      setResult({ totalRows, sheetCount: selectedSheets.size });
      setStep('done');
    } catch (err) {
      alert(`Import failed: ${err}`);
    } finally {
      setImporting(false);
    }
  }, [filePath, selectedSheets, mappings, duplicates, resolutions]);

  const handleReset = () => {
    setStep('select');
    setFilePath(null);
    setSheets([]);
    setSelectedSheets(new Set());
    setMappings([]);
    setDuplicates([]);
    setResolutions(new Map());
    setResult(null);
  };

  const totalSelectedRows = Array.from(selectedSheets).reduce(
    (sum, i) => sum + (sheets[i]?.totalRows ?? 0), 0
  );

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Import Spreadsheet</h2>

      {/* Step 1: File Selection */}
      {step === 'select' && (
        <div className="border-2 border-dashed border-gray-300 rounded-xl p-16 text-center">
          <p className="text-gray-500 mb-4">Select a spreadsheet file to import</p>
          <button
            onClick={handleFileSelect}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Choose File
          </button>
        </div>
      )}

      {/* Step 2: Sheet Selection (multi-sheet files only) */}
      {step === 'sheets' && sheets.length > 1 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              File: <span className="font-medium text-gray-700">{filePath?.split('/').pop()}</span>
            </p>
            <button onClick={handleReset} className="text-sm text-gray-500 hover:text-gray-700">
              Cancel
            </button>
          </div>

          <SheetSelector
            sheets={sheets}
            selectedIndices={selectedSheets}
            onSelectionChange={setSelectedSheets}
          />

          <div className="mt-4 flex items-center gap-4">
            <button
              onClick={handleSheetsConfirmed}
              disabled={selectedSheets.size === 0}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              Continue with {selectedSheets.size} Sheet{selectedSheets.size !== 1 ? 's' : ''}
            </button>
            {selectedSheets.size > 1 && (
              <p className="text-sm text-gray-500">
                The column mapping from the first sheet will be applied to all selected sheets
              </p>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Column Mapping */}
      {step === 'map' && sheets.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">
                File: <span className="font-medium text-gray-700">{filePath?.split('/').pop()}</span>
                {selectedSheets.size > 1 && (
                  <span className="ml-2 text-blue-600">
                    ({selectedSheets.size} sheets, {totalSelectedRows} total rows)
                  </span>
                )}
              </p>
              {selectedSheets.size > 1 && (
                <p className="text-xs text-gray-400 mt-1">
                  Mapping columns using sheet: {sheets[mappingSheetIndex].sheetName}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {sheets.length > 1 && (
                <button
                  onClick={() => setStep('sheets')}
                  className="text-sm text-blue-500 hover:text-blue-700"
                >
                  Change Sheets
                </button>
              )}
              <button onClick={handleReset} className="text-sm text-gray-500 hover:text-gray-700">
                Cancel
              </button>
            </div>
          </div>

          <ColumnMapper
            sheet={sheets[mappingSheetIndex]}
            mappings={mappings}
            onMappingsChange={setMappings}
          />

          <div className="mt-6 flex items-center gap-4">
            <button
              onClick={handleCheckDuplicates}
              disabled={checking || importing || mappings.every((m) => m.skip)}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {checking
                ? 'Checking for duplicates...'
                : `Import ${totalSelectedRows} Rows${selectedSheets.size > 1 ? ` from ${selectedSheets.size} Sheets` : ''}`}
            </button>
            <p className="text-sm text-gray-500">
              {mappings.filter((m) => !m.skip).length} of {mappings.length} columns mapped
            </p>
          </div>
        </div>
      )}

      {/* Step 4: Duplicate Review */}
      {step === 'review' && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              File: <span className="font-medium text-gray-700">{filePath?.split('/').pop()}</span>
            </p>
            <button onClick={() => setStep('map')} className="text-sm text-gray-500 hover:text-gray-700">
              Back to Mapping
            </button>
          </div>

          <DuplicateReview
            duplicates={duplicates}
            resolutions={resolutions}
            onResolutionChange={(index, resolution) => {
              setResolutions((prev) => new Map(prev).set(index, resolution));
            }}
            onApplyAll={(resolution) => {
              const next = new Map<number, Resolution>();
              duplicates.forEach((d) => next.set(d.incomingIndex, resolution));
              setResolutions(next);
            }}
          />

          <div className="mt-4">
            <button
              onClick={handleImport}
              disabled={importing}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {importing ? 'Importing...' : 'Confirm & Import'}
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Done */}
      {step === 'done' && result && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center">
          <p className="text-green-700 text-lg font-medium">
            Successfully imported {result.totalRows} rows
            {result.sheetCount > 1 ? ` from ${result.sheetCount} sheets` : ''}
          </p>
          {duplicates.length > 0 && (
            <p className="text-green-600 text-sm mt-2">
              {[...resolutions.values()].filter((r) => r === 'skip').length} duplicates skipped,{' '}
              {[...resolutions.values()].filter((r) => r === 'overwrite').length} overwritten
            </p>
          )}
          <button
            onClick={handleReset}
            className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Import Another File
          </button>
        </div>
      )}
    </div>
  );
}

function guessFieldType(
  header: string,
  sampleValues: (string | number | null)[]
): 'dimension' | 'metric' | 'date' {
  const lower = header.toLowerCase();
  if (lower.includes('date') || lower.includes('month') || lower.includes('year')) {
    return 'date';
  }

  const nonNull = sampleValues.filter((v) => v !== null);
  const numericCount = nonNull.filter((v) => typeof v === 'number').length;
  if (numericCount > nonNull.length * 0.7) {
    return 'metric';
  }

  return 'dimension';
}
