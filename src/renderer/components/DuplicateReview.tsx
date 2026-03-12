import React from 'react';

interface DuplicateCandidate {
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

type Resolution = 'skip' | 'overwrite' | 'keep_both';

interface Props {
  duplicates: DuplicateCandidate[];
  resolutions: Map<number, Resolution>;
  onResolutionChange: (index: number, resolution: Resolution) => void;
  onApplyAll: (resolution: Resolution) => void;
}

export default function DuplicateReview({ duplicates, resolutions, onResolutionChange, onApplyAll }: Props) {
  if (duplicates.length === 0) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 my-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-amber-800">
          {duplicates.length} Potential Duplicate{duplicates.length !== 1 ? 's' : ''} Found
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => onApplyAll('skip')}
            className="text-xs px-3 py-1 rounded bg-white border border-amber-300 text-amber-700 hover:bg-amber-100"
          >
            Skip All
          </button>
          <button
            onClick={() => onApplyAll('overwrite')}
            className="text-xs px-3 py-1 rounded bg-white border border-amber-300 text-amber-700 hover:bg-amber-100"
          >
            Overwrite All
          </button>
          <button
            onClick={() => onApplyAll('keep_both')}
            className="text-xs px-3 py-1 rounded bg-white border border-amber-300 text-amber-700 hover:bg-amber-100"
          >
            Keep Both All
          </button>
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {duplicates.map((dup, i) => {
          const resolution = resolutions.get(dup.incomingIndex) || 'skip';
          const allKeys = [...new Set([
            ...Object.keys(dup.incomingRow),
            ...Object.keys(dup.existingRecord.row_data),
          ])];

          return (
            <div key={i} className="bg-white rounded-lg border border-amber-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm">
                  <span className="font-medium text-amber-800">Row {dup.incomingIndex + 1}</span>
                  <span className="text-gray-500 ml-2">
                    Matched on: {dup.matchedFields.join(', ')} ({Math.round(dup.similarity * 100)}% similar)
                  </span>
                </div>
                <select
                  value={resolution}
                  onChange={(e) => onResolutionChange(dup.incomingIndex, e.target.value as Resolution)}
                  className="border rounded px-2 py-1 text-sm"
                >
                  <option value="skip">Skip (keep existing)</option>
                  <option value="overwrite">Overwrite existing</option>
                  <option value="keep_both">Keep both</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="font-medium text-gray-500 uppercase">Incoming</div>
                <div className="font-medium text-gray-500 uppercase">Existing</div>
                {allKeys.slice(0, 6).map((key) => (
                  <React.Fragment key={key}>
                    <div className="truncate">
                      <span className="text-gray-400">{key}:</span>{' '}
                      <span className={dup.matchedFields.includes(key) ? 'font-medium text-amber-700' : ''}>
                        {String(dup.incomingRow[key] ?? '—')}
                      </span>
                    </div>
                    <div className="truncate">
                      <span className="text-gray-400">{key}:</span>{' '}
                      <span className={dup.matchedFields.includes(key) ? 'font-medium text-amber-700' : ''}>
                        {String(dup.existingRecord.row_data[key] ?? '—')}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
