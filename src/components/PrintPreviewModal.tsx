import React, { useEffect } from 'react';
import { AlertCircle, Printer, X } from 'lucide-react';
import type {
  LabelSettings,
  OfferLabelEntry,
  PrintScope,
  RackLabelEntry,
} from '../types/labels';
import { A4_SPEC, buildA4Pages, calculatePrintSummary } from '../utils/pagination';
import { OfferLabelCard } from './OfferLabelCard';
import { RackLabelCard } from './RackLabelCard';

interface PrintPreviewModalProps {
  open: boolean;
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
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

  const [previewScale, setPreviewScale] = React.useState(PREVIEW_SCALE);

  useEffect(() => {
    if (!open) return;
    const updateScale = () => {
      const availableWidth = Math.max(260, window.innerWidth - 64);
      const maxScale = availableWidth / A4_WIDTH_PX;
      setPreviewScale(Math.min(PREVIEW_SCALE, maxScale));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [open]);

  if (!open) return null;

  const pages = buildA4Pages(offers, racks, scope);
  const summary = calculatePrintSummary(offers, racks, scope);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-800 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-preview-title"
    >
      {/* Top Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border-b border-slate-200 px-6 py-3.5 shrink-0">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <h2
              id="print-preview-title"
              className="text-base font-bold text-slate-900"
            >
              A4 Print Preview
            </h2>
            <p className="text-xs text-slate-600 tabular-nums">
              A4 Portrait (210mm × 297mm) · {summary.totalLabels}{' '}
              {summary.totalLabels === 1 ? 'label' : 'labels'} across{' '}
              {summary.totalPages}{' '}
              {summary.totalPages === 1 ? 'page' : 'pages'}
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Filter labels in print preview"
          >
            <button
              type="button"
              onClick={() => onChangeScope('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scope === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Labels ({offers.length + racks.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeScope('offer')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scope === 'offer'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Offer Only ({offers.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeScope('rack')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scope === 'rack'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rack Only ({racks.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onPrint(scope)}
            disabled={summary.totalLabels === 0 || hasValidationError}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print A4 Sheets
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print preview"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      {/* Validation Warning Banner */}
      {hasValidationError && summary.totalLabels > 0 && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 flex items-center gap-2 text-sm text-amber-900 shrink-0">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            Some labels in this selection have missing or invalid required prices/dates. Close preview and complete highlighted fields before printing.
          </span>
        </div>
      )}

      {/* Paginated A4 Sheets Scroll Canvas */}
      <div className="flex-1 overflow-y-auto bg-slate-800 p-6 sm:p-8">
        {pages.length === 0 ? (
          <div className="mx-auto max-w-md rounded-xl bg-white border border-slate-200 p-8 text-center mt-8">
            <h3 className="text-base font-semibold text-slate-900">
              No labels in this print selection
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Add Offer or Rack labels in the editor before previewing or printing A4 pages.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-8">
            {pages.map((page) => (
              <div key={page.pageNumber} className="flex flex-col items-center gap-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-200 tabular-nums">
                  <span>
                    Page {page.pageNumber} of {pages.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {page.type === 'offer'
                      ? `Offer Price Labels (${page.items.length} / ${A4_SPEC.offer.perPage} max)`
                      : `Rack Price Labels (${page.items.length} / ${A4_SPEC.rack.perPage} max)`}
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
                  className="relative overflow-hidden rounded-xs shadow-2xl ring-1 ring-slate-950/20"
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
                    ) : (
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
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
