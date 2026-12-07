import React, { useEffect } from 'react';
import { AlertCircle, Printer, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  DiscountRackLabelEntry,
  LabelSettings,
  NewArrivalLabelEntry,
  OfferLabelEntry,
  PrintScope,
  RackLabelEntry,
} from '../types/labels';
import {
  A4_SPEC,
  buildA4Pages,
  calculatePrintSummary,
  getDiscountRackA4Spec,
} from '../utils/pagination';
import { DiscountRackLabelCard } from './DiscountRackLabelCard';
import { NewArrivalLabelCard } from './NewArrivalLabelCard';
import { OfferLabelCard } from './OfferLabelCard';
import { RackLabelCard } from './RackLabelCard';

interface PrintPreviewModalProps {
  open: boolean;
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  newArrivals: NewArrivalLabelEntry[];
  discountRacks: DiscountRackLabelEntry[];
  scope: PrintScope;
  settings: LabelSettings;
  hasValidationError: boolean;
  onChangeScope: (scope: PrintScope) => void;
  onPrint: (scope: PrintScope) => void;
  onClose: () => void;
}

const PREVIEW_SCALE = 0.72;
// 210mm x 297mm in CSS px at 96dpi (~793.7px x 1122.5px)
const A4_WIDTH_PX = (210 / 25.4) * 96;
const A4_HEIGHT_PX = (297 / 25.4) * 96;

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  open,
  offers,
  racks,
  newArrivals,
  discountRacks,
  scope,
  settings,
  hasValidationError,
  onChangeScope,
  onPrint,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const [fitScale, setFitScale] = React.useState(PREVIEW_SCALE);
  const [zoomFactor, setZoomFactor] = React.useState(1);

  useEffect(() => {
    if (!open) return;
    setZoomFactor(1);
    const updateScale = () => {
      const horizontalPadding = window.innerWidth < 640 ? 32 : 64;
      const availableWidth = Math.max(240, window.innerWidth - horizontalPadding);
      const maxScale = availableWidth / A4_WIDTH_PX;
      setFitScale(Math.min(PREVIEW_SCALE, maxScale));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [open]);

  const previewScale = Math.min(1.35, fitScale * zoomFactor);

  const discountSize = settings.discountRackSize === '3x2' ? '3x2' : '2x3';
  const discountSpec = getDiscountRackA4Spec(discountSize);
  const pages = buildA4Pages(
    offers,
    racks,
    scope,
    newArrivals,
    discountRacks,
    discountSize
  );
  const summary = calculatePrintSummary(
    offers,
    racks,
    scope,
    newArrivals,
    discountRacks,
    discountSize
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col bg-[var(--preview-scrim)] backdrop-blur-xl no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-preview-title"
        >
          {/* Top Preview Toolbar */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 liquid-glass-header px-4 sm:px-6 py-3 shrink-0">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="flex-1 min-w-[180px]">
                <h2
                  id="print-preview-title"
                  className="text-base font-bold text-[var(--text-primary)]"
                >
                  A4 Print Preview
                </h2>
                <p className="text-xs text-[var(--text-muted)] tabular-nums">
                  A4 Portrait (210mm × 297mm) · {summary.totalLabels}{' '}
                  {summary.totalLabels === 1 ? 'label' : 'labels'} across{' '}
                  {summary.totalPages}{' '}
                  {summary.totalPages === 1 ? 'page' : 'pages'}
                </p>
              </div>

              <div
                className="flex flex-wrap items-center gap-1 p-1 rounded-xl liquid-glass-segmented w-full sm:w-auto"
                role="group"
                aria-label="Filter labels in print preview"
              >
                <button
                  type="button"
                  onClick={() => onChangeScope('all')}
                  className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === 'all'
                      ? 'liquid-glass-cta shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--subtle-hover)]'
                  }`}
                >
                  All ({offers.length + racks.length + newArrivals.length + discountRacks.length})
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScope('offer')}
                  className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === 'offer'
                      ? 'liquid-glass-cta shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--subtle-hover)]'
                  }`}
                >
                  Offer ({offers.length})
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScope('rack')}
                  className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === 'rack'
                      ? 'liquid-glass-cta shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--subtle-hover)]'
                  }`}
                >
                  Rack ({racks.length})
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScope('newArrival')}
                  className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === 'newArrival'
                      ? 'liquid-glass-cta shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--subtle-hover)]'
                  }`}
                >
                  New ({newArrivals.length})
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScope('discountRack')}
                  className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === 'discountRack'
                      ? 'liquid-glass-cta shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--subtle-hover)]'
                  }`}
                >
                  Discount ({discountRacks.length})
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0">
              <div
                className="inline-flex items-center rounded-xl liquid-glass-segmented p-0.5"
                role="group"
                aria-label="Zoom print preview"
              >
                <button
                  type="button"
                  onClick={() =>
                    setZoomFactor((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
                  }
                  disabled={zoomFactor <= 0.75}
                  aria-label="Zoom out A4 preview"
                  className="p-2 sm:p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ZoomOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomFactor(1)}
                  className="px-2 text-xs font-semibold text-[var(--text-primary)] tabular-nums cursor-pointer"
                >
                  {zoomFactor === 1 ? 'Fit' : `${Math.round(zoomFactor * 100)}%`}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoomFactor((z) => Math.min(2, Number((z + 0.25).toFixed(2))))
                  }
                  disabled={zoomFactor >= 2}
                  aria-label="Zoom in A4 preview"
                  className="p-2 sm:p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ZoomIn className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPrint(scope)}
                  disabled={summary.totalLabels === 0 || hasValidationError}
                  className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[40px] sm:min-h-0 text-xs sm:text-sm font-semibold rounded-xl liquid-glass-cta disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print A4 Sheets
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close print preview"
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-0 text-xs sm:text-sm font-medium rounded-xl liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Close
                </button>
              </div>
            </div>
          </div>

          {/* Validation Warning Banner */}
          {hasValidationError && summary.totalLabels > 0 && (
            <div className="bg-[var(--warning-bg)] border-b border-[var(--warning-border)] px-4 sm:px-6 py-2.5 flex items-center gap-2 text-xs sm:text-sm text-[var(--warning-text)] shrink-0">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Some labels in this selection have missing or invalid required prices/dates. Close preview and complete highlighted fields before printing.
              </span>
            </div>
          )}

          {/* Paginated A4 Sheets Scroll Canvas */}
          <div className="flex-1 overflow-auto p-4 sm:p-8">
            {pages.length === 0 ? (
              <div className="mx-auto max-w-md rounded-2xl liquid-glass-panel p-8 text-center mt-8">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  No labels in this print selection
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  Add Offer, Rack, New Arrival, or Discount Rack labels in the editor before previewing or printing A4 pages.
                </p>
              </div>
            ) : (
              <div className="min-w-full w-fit flex flex-col items-center gap-8">
                {pages.map((page) => (
                  <div key={page.pageNumber} className="flex flex-col items-center gap-2.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                      <span>
                        Page {page.pageNumber} of {pages.length}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {page.type === 'offer'
                          ? `Offer Price Labels (${page.items.length} / ${A4_SPEC.offer.perPage} max)`
                          : page.type === 'rack'
                            ? `Rack Price Labels (${page.items.length} / ${A4_SPEC.rack.perPage} max)`
                            : page.type === 'newArrival'
                              ? `New Arrival Labels (${page.items.length} / ${A4_SPEC.newArrival.perPage} max)`
                              : `Discount Rack Labels (${page.items.length} / ${discountSpec.perPage} max)`}
                      </span>
                    </div>

                    {/* Scaled exact A4 Paper Frame */}
                    <div
                      data-testid={`a4-preview-page-${page.pageNumber}`}
                      style={{
                        width: `${A4_WIDTH_PX * previewScale}px`,
                        height: `${A4_HEIGHT_PX * previewScale}px`,
                        backgroundColor: '#FFFFFF',
                      }}
                      className="relative overflow-hidden rounded-xs shadow-[0_20px_54px_rgba(15,23,42,0.28)] ring-1 ring-black/10"
                    >
                      <div
                        style={{
                          width: `${A4_SPEC.pageWidthMm}mm`,
                          height: `${A4_SPEC.pageHeightMm}mm`,
                          padding: `${A4_SPEC.marginMm}mm`,
                          transform: `scale(${previewScale})`,
                          transformOrigin: 'top left',
                          boxSizing: 'border-box',
                          backgroundColor: '#FFFFFF',
                        }}
                      >
                        {page.type === 'offer' ? (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: `repeat(${A4_SPEC.offer.columns}, ${A4_SPEC.offer.widthIn}in)`,
                              gap: `${A4_SPEC.offer.gapMm}mm`,
                              justifyContent: 'start',
                              alignContent: 'start',
                            }}
                          >
                            {(page.items as OfferLabelEntry[]).map((entry) => (
                              <OfferLabelCard
                                key={entry.id}
                                entry={entry}
                                showCurrencySymbol={settings.showCurrencySymbol}
                                showReference={settings.showReferenceOnOfferLabel}
                                showCutGuide={settings.showCutGuides}
                                forPrint
                              />
                            ))}
                          </div>
                        ) : page.type === 'rack' ? (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: `repeat(${A4_SPEC.rack.columns}, ${A4_SPEC.rack.widthIn}in)`,
                              gap: `${A4_SPEC.rack.gapMm}mm`,
                              justifyContent: 'start',
                              alignContent: 'start',
                            }}
                          >
                            {(page.items as RackLabelEntry[]).map((entry) => (
                              <RackLabelCard
                                key={entry.id}
                                entry={entry}
                                showCurrencySymbol={settings.showCurrencySymbol}
                                showCutGuide={settings.showCutGuides}
                                forPrint
                              />
                            ))}
                          </div>
                        ) : page.type === 'newArrival' ? (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: `repeat(${A4_SPEC.newArrival.columns}, ${A4_SPEC.newArrival.widthIn}in)`,
                              gap: `${A4_SPEC.newArrival.gapMm}mm`,
                              justifyContent: 'start',
                              alignContent: 'start',
                            }}
                          >
                            {(page.items as NewArrivalLabelEntry[]).map((entry) => (
                              <NewArrivalLabelCard
                                key={entry.id}
                                entry={entry}
                                showCurrencySymbol={settings.showCurrencySymbol}
                                showCutGuide={settings.showCutGuides}
                                forPrint
                              />
                            ))}
                          </div>
                        ) : (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: `repeat(${discountSpec.columns}, ${discountSpec.widthIn}in)`,
                              gap: `${discountSpec.gapMm}mm`,
                              justifyContent: 'start',
                              alignContent: 'start',
                            }}
                          >
                            {(page.items as DiscountRackLabelEntry[]).map((entry) => (
                              <DiscountRackLabelCard
                                key={entry.id}
                                entry={entry}
                                showCurrencySymbol={settings.showCurrencySymbol}
                                size={discountSize}
                                showCutGuide={settings.showCutGuides}
                                forPrint
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
