import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  DiscountRackLabelEntry,
  LabelSection,
  NewArrivalLabelEntry,
  OfferLabelEntry,
  RackLabelEntry,
} from '../types/labels';
import {
  parseBulkDiscountRackText,
  parseBulkNewArrivalText,
  parseBulkOfferText,
  parseBulkRackText,
} from '../utils/bulkImport';

interface BulkPasteModalProps {
  open: boolean;
  mode: LabelSection;
  onAddOffers: (entries: OfferLabelEntry[]) => void;
  onAddRacks: (entries: RackLabelEntry[]) => void;
  onAddNewArrivals: (entries: NewArrivalLabelEntry[]) => void;
  onAddDiscountRacks: (entries: DiscountRackLabelEntry[]) => void;
  onClose: () => void;
}

export const BulkPasteModal: React.FC<BulkPasteModalProps> = ({
  open,
  mode,
  onAddOffers,
  onAddRacks,
  onAddNewArrivals,
  onAddDiscountRacks,
  onClose,
}) => {
  const [rawText, setRawText] = useState('');

  useEffect(() => {
    if (!open) {
      setRawText('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    setRawText('');
  }, [mode]);

  const offerParse = useMemo(
    () => (mode === 'offer' ? parseBulkOfferText(rawText) : { entries: [], errors: [] }),
    [mode, rawText]
  );

  const rackParse = useMemo(
    () => (mode === 'rack' ? parseBulkRackText(rawText) : { entries: [], errors: [] }),
    [mode, rawText]
  );

  const arrivalParse = useMemo(
    () =>
      mode === 'newArrival'
        ? parseBulkNewArrivalText(rawText)
        : { entries: [], errors: [] },
    [mode, rawText]
  );

  const discountParse = useMemo(
    () =>
      mode === 'discountRack'
        ? parseBulkDiscountRackText(rawText)
        : { entries: [], errors: [] },
    [mode, rawText]
  );

  const validCount =
    mode === 'offer'
      ? offerParse.entries.length
      : mode === 'rack'
        ? rackParse.entries.length
        : mode === 'newArrival'
          ? arrivalParse.entries.length
          : discountParse.entries.length;
  const errors =
    mode === 'offer'
      ? offerParse.errors
      : mode === 'rack'
        ? rackParse.errors
        : mode === 'newArrival'
          ? arrivalParse.errors
          : discountParse.errors;

  const handleApply = () => {
    if (validCount === 0) return;
    if (mode === 'offer') {
      onAddOffers(offerParse.entries);
    } else if (mode === 'rack') {
      onAddRacks(rackParse.entries);
    } else if (mode === 'newArrival') {
      onAddNewArrivals(arrivalParse.entries);
    } else {
      onAddDiscountRacks(discountParse.entries);
    }
    setRawText('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay-scrim)] backdrop-blur-md p-3 sm:p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-paste-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl liquid-glass-popover p-4 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--divider)]">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl liquid-glass-chip text-[var(--text-primary)]">
                  <ClipboardPaste className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="bulk-paste-title" className="text-base font-bold text-[var(--text-primary)]">
                    {mode === 'offer'
                      ? 'Paste Multiple Offer Labels'
                      : mode === 'rack'
                        ? 'Paste Multiple Rack Labels'
                        : mode === 'newArrival'
                          ? 'Paste Multiple New Arrival Labels'
                          : 'Paste Multiple Discount Rack Labels'}
                  </h2>
                  <p className="mt-0.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {mode === 'offer'
                      ? 'Paste one product per line from Excel or text: WAS, NOW (optional Expiry) — or Item Name, Product Code, WAS, NOW, Expiry.'
                      : mode === 'discountRack'
                        ? 'Paste one item per line: Original Price, Discount % — or Item Name, Original Price, Discount % — or Item Name, Product Code, Original Price, Discount %.'
                        : 'Paste one item per line from Excel or text: Price — or Item Name, Price — or Item Name, Product Code, Price.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close paste multiple dialog"
                className="rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--subtle-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="bulk-paste-textarea" className="text-xs font-semibold text-[var(--text-secondary)]">
                  Paste rows (comma, tab, or pipe separated)
                </label>
              </div>
              <textarea
                id="bulk-paste-textarea"
                rows={7}
                autoFocus
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={
                  mode === 'offer'
                    ? 'WAS Price, NOW Price\nWAS Price, NOW Price, DD/MM/YYYY\nItem Name, Product Code, WAS Price, NOW Price, DD/MM/YYYY'
                    : mode === 'discountRack'
                      ? '100.00, 20\nWireless Mouse, 100.00, 20\nWireless Mouse, WM-01, 100.00, 20'
                      : 'Price\nItem Name, Price\nItem Name, Product Code, Price'
                }
                className="w-full rounded-xl liquid-glass-input p-3.5 text-base sm:text-sm font-code"
              />
            </div>

            {/* Live Parse Summary */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                Ready to add: {validCount} {validCount === 1 ? 'label' : 'labels'}
              </span>
              {errors.length > 0 && (
                <span className="font-medium text-[var(--warning-text)] tabular-nums">
                  {errors.length} {errors.length === 1 ? 'line skipped' : 'lines skipped'} (check format)
                </span>
              )}
            </div>

            {errors.length > 0 && (
              <div className="mt-2 max-h-28 overflow-y-auto rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-3 text-xs text-[var(--warning-text)] space-y-1">
                {errors.map((err) => (
                  <div key={`${err.lineNumber}-${err.raw}`} className="tabular-nums">
                    <span className="font-semibold">Line {err.lineNumber}:</span> {err.reason}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-xl liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={validCount === 0}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-semibold rounded-xl liquid-glass-cta disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add {validCount > 0 ? validCount : ''}{' '}
                {mode === 'offer'
                  ? 'Offer'
                  : mode === 'rack'
                    ? 'Rack'
                    : mode === 'newArrival'
                      ? 'New Arrival'
                      : 'Discount Rack'}{' '}
                {validCount === 1 ? 'Label' : 'Labels'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
