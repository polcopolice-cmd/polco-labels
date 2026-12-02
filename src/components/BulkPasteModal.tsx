import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste, Plus, X } from 'lucide-react';
import type { LabelSection, OfferLabelEntry, RackLabelEntry } from '../types/labels';
import { parseBulkOfferText, parseBulkRackText } from '../utils/bulkImport';

interface BulkPasteModalProps {
  open: boolean;
  mode: LabelSection;
  onAddOffers: (entries: OfferLabelEntry[]) => void;
  onAddRacks: (entries: RackLabelEntry[]) => void;
  onClose: () => void;
}

export const BulkPasteModal: React.FC<BulkPasteModalProps> = ({
  open,
  mode,
  onAddOffers,
  onAddRacks,
  onClose,
}) => {
  const [rawText, setRawText] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const offerParse = useMemo(
    () => (mode === 'offer' ? parseBulkOfferText(rawText) : { entries: [], errors: [] }),
    [mode, rawText]
  );

  const rackParse = useMemo(
    () => (mode === 'rack' ? parseBulkRackText(rawText) : { entries: [], errors: [] }),
    [mode, rawText]
  );

  if (!open) return null;

  const validCount = mode === 'offer' ? offerParse.entries.length : rackParse.entries.length;
  const errors = mode === 'offer' ? offerParse.errors : rackParse.errors;

  const handleApply = () => {
    if (validCount === 0) return;
    if (mode === 'offer') {
      onAddOffers(offerParse.entries);
    } else {
      onAddRacks(rackParse.entries);
    }
    setRawText('');
    onClose();
  };

  const handleLoadExample = () => {
    if (mode === 'offer') {
      setRawText(
        [
          'Sugar 1kg, PLC-501, 25.00, 19.50, 31/12/2026',
          'Cooking Oil 2L, PLC-502, 110.00, 89.00, 31/12/2026',
          '145.00, 119.00, 2026-12-25',
        ].join('\n')
      );
    } else {
      setRawText(
        [
          '48.00',
          'Condensed Milk 390g, 26.50',
          'Mineral Water 1.5L, PLC-3110, 12.00',
        ].join('\n')
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-paste-title"
    >
      <div className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 shadow-xl p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
              <ClipboardPaste className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="bulk-paste-title" className="text-base font-bold text-slate-900">
                {mode === 'offer'
                  ? 'Paste Multiple Offer Labels'
                  : 'Paste Multiple Rack Labels'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {mode === 'offer'
                  ? 'Paste one product per line from Excel or text: WAS, NOW, Expiry — or Item Name, Product Code, WAS, NOW, Expiry.'
                  : 'Paste one item per line from Excel or text: Price — or Item Name, Price — or Item Name, Product Code, Price.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close paste multiple dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="bulk-paste-textarea" className="text-xs font-semibold text-slate-700">
              Paste rows (comma, tab, or pipe separated)
            </label>
            <button
              type="button"
              onClick={handleLoadExample}
              className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
            >
              Insert Example Rows
            </button>
          </div>
          <textarea
            id="bulk-paste-textarea"
            rows={7}
            autoFocus
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              mode === 'offer'
                ? 'Basmati Rice 5kg, PLC-1042, 185.00, 149.00, 31/12/2026\n240.00, 195.50, 25/12/2026'
                : '48.00\nCondensed Milk 390g, 26.50\nMineral Water 1.5L, PLC-3110, 12.00'
            }
            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm font-code text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>

        {/* Live Parse Summary */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-700 tabular-nums">
            Ready to add: {validCount} {validCount === 1 ? 'label' : 'labels'}
          </span>
          {errors.length > 0 && (
            <span className="font-medium text-amber-700 tabular-nums">
              {errors.length} {errors.length === 1 ? 'line skipped' : 'lines skipped'} (check format)
            </span>
          )}
        </div>

        {errors.length > 0 && (
          <div className="mt-2 max-h-28 overflow-y-auto rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900 space-y-1">
            {errors.map((err) => (
              <div key={`${err.lineNumber}-${err.raw}`} className="tabular-nums">
                <span className="font-semibold">Line {err.lineNumber}:</span> {err.reason}
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={validCount === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add {validCount > 0 ? validCount : ''} {mode === 'offer' ? 'Offer' : 'Rack'}{' '}
            {validCount === 1 ? 'Label' : 'Labels'}
          </button>
        </div>
      </div>
    </div>
  );
};
