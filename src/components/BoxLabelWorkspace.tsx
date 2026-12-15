import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BOX_MAX_FONT_PT,
  BOX_MIN_FONT_PT,
  buildBoxLabelPages,
  calculateBoxPageGeometry,
  validateBoxLabelConfig,
  type BoxFontElementKey,
  type BoxLabelConfig,
  type BoxLabelPage,
} from '../utils/boxLabels';
import { BoxPageSheet } from './BoxPageSheet';

interface BoxLabelWorkspaceProps {
  config: BoxLabelConfig;
  onChangeConfig: (next: BoxLabelConfig) => void;
  onResetConfig: () => void;
  onPrintBoxLabels: (mode: 'all' | 'currentPage', pageNumber?: number) => void;
}

const MM_TO_PX = 96 / 25.4;

const FORMAT_PRESETS = [
  'Box {number}/{total}',
  'BOX NO. {number}',
  'CARTON {number} OF {total}',
  '{name} – BOX {number}/{total}',
];

interface FontSizeRowProps {
  id: string;
  label: string;
  value: number;
  error?: string;
  onChange: (nextVal: number) => void;
}

const FontSizeRow: React.FC<FontSizeRowProps> = ({
  id,
  label,
  value,
  error,
  onChange,
}) => {
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const handleInputChange = (raw: string) => {
    setDraft(raw);
    const trimmed = raw.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      if (trimmed === '') {
        onChange(0);
      }
      return;
    }
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      onChange(num);
    }
  };

  const stepDown = () => {
    const base = Number.isFinite(value) && value >= BOX_MIN_FONT_PT ? value : 12;
    const next = Math.max(BOX_MIN_FONT_PT, Math.min(BOX_MAX_FONT_PT, base - 1));
    onChange(next);
  };

  const stepUp = () => {
    const base = Number.isFinite(value) && value >= BOX_MIN_FONT_PT ? value : 12;
    const next = Math.min(BOX_MAX_FONT_PT, Math.max(BOX_MIN_FONT_PT, base + 1));
    onChange(next);
  };

  return (
    <div className="py-2 border-b border-[var(--divider-subtle)] last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] min-w-0 truncate"
        >
          {label}
        </label>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={stepDown}
            disabled={value <= BOX_MIN_FONT_PT}
            aria-label={`Decrease ${label} font size`}
            className="inline-flex items-center justify-center h-9 w-9 sm:h-8 sm:w-8 rounded-lg liquid-glass-btn disabled:opacity-35 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="relative flex items-center">
            <input
              id={id}
              data-testid={`box-font-input-${id}`}
              type="text"
              inputMode="numeric"
              value={draft}
              onChange={(e) => handleInputChange(e.target.value)}
              aria-invalid={Boolean(error)}
              className={`w-16 h-9 sm:h-8 rounded-lg liquid-glass-input px-2 pr-6 text-center text-sm font-semibold tabular-nums ${
                error ? '!border-red-400/70 !bg-[var(--danger-input-bg)]' : ''
              }`}
            />
            <span className="pointer-events-none absolute right-2 text-[11px] font-medium text-[var(--text-muted)]">
              pt
            </span>
          </div>

          <button
            type="button"
            onClick={stepUp}
            disabled={value >= BOX_MAX_FONT_PT}
            aria-label={`Increase ${label} font size`}
            className="inline-flex items-center justify-center h-9 w-9 sm:h-8 sm:w-8 rounded-lg liquid-glass-btn disabled:opacity-35 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      {error && (
        <p className="mt-1 text-xs font-medium text-[var(--danger-text)] text-right">
          {error}
        </p>
      )}
    </div>
  );
};

export const BoxLabelWorkspace: React.FC<BoxLabelWorkspaceProps> = ({
  config,
  onChangeConfig,
  onResetConfig,
  onPrintBoxLabels,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [previewAllPages, setPreviewAllPages] = useState<boolean>(false);
  const [showAllBatchPages, setShowAllBatchPages] = useState<boolean>(false);
  const [zoomFactor, setZoomFactor] = useState<number>(1);
  const [resetFeedback, setResetFeedback] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(640);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    setStageWidth(el.clientWidth || 640);
    return () => observer.disconnect();
  }, []);

  const errors = useMemo(() => validateBoxLabelConfig(config), [config]);
  const hasErrors = Object.keys(errors).length > 0;

  const geometry = useMemo(() => calculateBoxPageGeometry(config), [config]);
  const pages = useMemo(() => buildBoxLabelPages(config), [config]);

  useEffect(() => {
    if (pages.length === 0) {
      setCurrentPage(1);
      return;
    }
    setCurrentPage((prev) => Math.min(Math.max(1, prev), pages.length));
  }, [pages.length]);

  useEffect(() => {
    setShowAllBatchPages(false);
  }, [pages.length, previewAllPages]);

  const updateField = <K extends keyof BoxLabelConfig>(
    key: K,
    val: BoxLabelConfig[K]
  ) => {
    setResetFeedback(false);
    onChangeConfig({
      ...config,
      [key]: val,
    });
  };

  const updateFontSize = (key: BoxFontElementKey, val: number) => {
    setResetFeedback(false);
    onChangeConfig({
      ...config,
      fontSizes: {
        ...config.fontSizes,
        [key]: val,
      },
    });
  };

  const handleReset = () => {
    onResetConfig();
    setCurrentPage(1);
    setZoomFactor(1);
    setResetFeedback(true);
    window.setTimeout(() => setResetFeedback(false), 2400);
  };

  const pageWidthPx = geometry.pageWidthMm * MM_TO_PX;
  const pageHeightPx = geometry.pageHeightMm * MM_TO_PX;
  const availableWidth = Math.max(240, stageWidth - 24);
  const fitScale = Math.min(0.85, availableWidth / pageWidthPx);
  const effectiveScale = Math.min(1.5, Math.max(0.2, fitScale * zoomFactor));

  const safeCurrentPage = Math.min(
    Math.max(1, currentPage),
    Math.max(1, pages.length)
  );
  const activePageObj: BoxLabelPage | undefined = pages[safeCurrentPage - 1];

  const maxInitialAllPages = 20;
  const displayedPages: BoxLabelPage[] = previewAllPages
    ? showAllBatchPages
      ? pages
      : pages.slice(0, maxInitialAllPages)
    : activePageObj
      ? [activePageObj]
      : [];

  const totalBoxesCount = pages.reduce((acc, p) => acc + p.items.length, 0);

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
      data-testid="box-label-workspace"
    >
      {/* Left Column: Box Label Configuration & Print Actions */}
      <div className="lg:col-span-5 flex flex-col gap-4 min-w-0">
        {/* A. Organization Information */}
        <section className="rounded-2xl liquid-glass-card p-4 sm:p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)] pb-3 border-b border-[var(--divider-subtle)]">
            Organization Information
          </h2>

          <div className="mt-3.5 flex flex-col gap-3.5">
            <div>
              <label
                htmlFor="box-org-name"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Shop / Organization Name
              </label>
              <input
                id="box-org-name"
                data-testid="box-org-name-input"
                type="text"
                value={config.organizationName}
                onChange={(e) => updateField('organizationName', e.target.value)}
                placeholder="e.g. POLICE SHOP ADDU"
                aria-invalid={Boolean(errors.organizationName)}
                className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm ${
                  errors.organizationName
                    ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                    : ''
                }`}
              />
              {errors.organizationName && (
                <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                  {errors.organizationName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="box-location"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Shop Location / Address
              </label>
              <input
                id="box-location"
                data-testid="box-location-input"
                type="text"
                value={config.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="e.g. (NCPLE, S. Hithadhoo)"
                className="w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="box-contact"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Contact Number
                </label>
                <input
                  id="box-contact"
                  data-testid="box-contact-input"
                  type="text"
                  value={config.contactNumber}
                  onChange={(e) => updateField('contactNumber', e.target.value)}
                  placeholder="e.g. 7935976"
                  className="w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="box-additional"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Additional Line (Optional)
                </label>
                <input
                  id="box-additional"
                  data-testid="box-additional-input"
                  type="text"
                  value={config.additionalLine}
                  onChange={(e) => updateField('additionalLine', e.target.value)}
                  placeholder="Optional · hidden when empty"
                  className="w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* B. Box Numbering Settings */}
        <section className="rounded-2xl liquid-glass-card p-4 sm:p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)] pb-3 border-b border-[var(--divider-subtle)]">
            Box Numbering Settings
          </h2>

          <div className="mt-3.5 flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-3.5 items-start">
              <div>
                <label
                  htmlFor="box-start-num"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Starting Box Number *
                </label>
                <input
                  id="box-start-num"
                  data-testid="box-start-number-input"
                  type="text"
                  inputMode="numeric"
                  value={config.startingBoxNumber}
                  onChange={(e) =>
                    updateField('startingBoxNumber', e.target.value)
                  }
                  aria-invalid={Boolean(errors.startingBoxNumber)}
                  className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                    errors.startingBoxNumber
                      ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                      : ''
                  }`}
                />
                {errors.startingBoxNumber && (
                  <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                    {errors.startingBoxNumber}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="box-total-count"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Total Number of Boxes *
                </label>
                <input
                  id="box-total-count"
                  data-testid="box-total-boxes-input"
                  type="text"
                  inputMode="numeric"
                  value={config.totalBoxes}
                  onChange={(e) => updateField('totalBoxes', e.target.value)}
                  aria-invalid={Boolean(errors.totalBoxes)}
                  className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                    errors.totalBoxes
                      ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                      : ''
                  }`}
                />
                {errors.totalBoxes && (
                  <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                    {errors.totalBoxes}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="box-number-format"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Number Format *
              </label>
              <input
                id="box-number-format"
                data-testid="box-number-format-input"
                type="text"
                value={config.numberFormat}
                onChange={(e) => updateField('numberFormat', e.target.value)}
                placeholder="Box {number}/{total}"
                aria-invalid={Boolean(errors.numberFormat)}
                className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm font-code ${
                  errors.numberFormat
                    ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                    : ''
                }`}
              />
              {errors.numberFormat && (
                <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                  {errors.numberFormat}
                </p>
              )}

              <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                Placeholders: <code className="font-code">{'{number}'}</code> ·{' '}
                <code className="font-code">{'{total}'}</code> ·{' '}
                <code className="font-code">{'{name}'}</code>
              </p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {FORMAT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateField('numberFormat', preset)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      config.numberFormat === preset
                        ? 'liquid-glass-cta shadow-xs'
                        : 'liquid-glass-btn'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* C. Editable Text Size Controls */}
        <section className="rounded-2xl liquid-glass-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--divider-subtle)]">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Text Sizes (pt)
            </h2>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {BOX_MIN_FONT_PT}–{BOX_MAX_FONT_PT} pt
            </span>
          </div>

          <div className="mt-2">
            <FontSizeRow
              id="org-font"
              label="Shop / Organization Name"
              value={config.fontSizes.organizationName}
              error={errors.fontSizes?.organizationName}
              onChange={(val) => updateFontSize('organizationName', val)}
            />
            <FontSizeRow
              id="location-font"
              label="Location / Address"
              value={config.fontSizes.location}
              error={errors.fontSizes?.location}
              onChange={(val) => updateFontSize('location', val)}
            />
            <FontSizeRow
              id="contact-font"
              label="Contact Number"
              value={config.fontSizes.contactNumber}
              error={errors.fontSizes?.contactNumber}
              onChange={(val) => updateFontSize('contactNumber', val)}
            />
            <FontSizeRow
              id="box-number-font"
              label="Box Number"
              value={config.fontSizes.boxNumber}
              error={errors.fontSizes?.boxNumber}
              onChange={(val) => updateFontSize('boxNumber', val)}
            />
            <FontSizeRow
              id="additional-font"
              label="Additional Line"
              value={config.fontSizes.additionalLine}
              error={errors.fontSizes?.additionalLine}
              onChange={(val) => updateFontSize('additionalLine', val)}
            />
          </div>
        </section>

        {/* D. Page & Print Settings */}
        <section className="rounded-2xl liquid-glass-card p-4 sm:p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)] pb-3 border-b border-[var(--divider-subtle)]">
            Page &amp; Print Settings
          </h2>

          <div className="mt-3.5 flex flex-col gap-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Paper Size
                </span>
                <div
                  className="grid grid-cols-2 p-1 rounded-xl liquid-glass-segmented"
                  role="group"
                  aria-label="Paper size"
                >
                  <button
                    type="button"
                    data-testid="box-paper-a4"
                    aria-pressed={config.paperSize === 'A4'}
                    onClick={() => updateField('paperSize', 'A4')}
                    className={`py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                      config.paperSize === 'A4'
                        ? 'liquid-glass-cta shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    A4
                  </button>
                  <button
                    type="button"
                    data-testid="box-paper-letter"
                    aria-pressed={config.paperSize === 'Letter'}
                    onClick={() => updateField('paperSize', 'Letter')}
                    className={`py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                      config.paperSize === 'Letter'
                        ? 'liquid-glass-cta shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Letter
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Orientation
                </span>
                <div
                  className="grid grid-cols-2 p-1 rounded-xl liquid-glass-segmented"
                  role="group"
                  aria-label="Page orientation"
                >
                  <button
                    type="button"
                    data-testid="box-orient-landscape"
                    aria-pressed={config.orientation === 'landscape'}
                    onClick={() => updateField('orientation', 'landscape')}
                    className={`py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                      config.orientation === 'landscape'
                        ? 'liquid-glass-cta shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Landscape
                  </button>
                  <button
                    type="button"
                    data-testid="box-orient-portrait"
                    aria-pressed={config.orientation === 'portrait'}
                    onClick={() => updateField('orientation', 'portrait')}
                    className={`py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                      config.orientation === 'portrait'
                        ? 'liquid-glass-cta shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Portrait
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 items-start">
              <div>
                <label
                  htmlFor="box-labels-per-page"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Labels Per Page *
                </label>
                <input
                  id="box-labels-per-page"
                  data-testid="box-labels-per-page-input"
                  type="text"
                  inputMode="numeric"
                  value={config.labelsPerPage}
                  onChange={(e) => updateField('labelsPerPage', e.target.value)}
                  aria-invalid={Boolean(errors.labelsPerPage)}
                  className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                    errors.labelsPerPage
                      ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                      : ''
                  }`}
                />
                {errors.labelsPerPage && (
                  <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                    {errors.labelsPerPage}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="box-margin-mm"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Page Margins (mm) *
                </label>
                <input
                  id="box-margin-mm"
                  data-testid="box-margin-mm-input"
                  type="text"
                  inputMode="decimal"
                  value={config.marginMm}
                  onChange={(e) => updateField('marginMm', e.target.value)}
                  aria-invalid={Boolean(errors.marginMm)}
                  className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                    errors.marginMm
                      ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                      : ''
                  }`}
                />
                {errors.marginMm && (
                  <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                    {errors.marginMm}
                  </p>
                )}
              </div>
            </div>

            {errors.pageFit && (
              <p className="text-xs font-medium text-[var(--danger-text)]">
                {errors.pageFit}
              </p>
            )}

            <div className="pt-2 border-t border-[var(--divider-subtle)] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
              <span>{totalBoxesCount} boxes</span>
              <span aria-hidden="true">·</span>
              <span>{geometry.labelsPerPage} per page</span>
              <span aria-hidden="true">·</span>
              <span data-testid="box-total-pages-summary" className="font-semibold text-[var(--text-primary)]">
                {pages.length} {pages.length === 1 ? 'page' : 'pages'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Label {geometry.labelWidthMm.toFixed(0)} × {geometry.labelHeightMm.toFixed(1)} mm
              </span>
            </div>
          </div>
        </section>

        {/* E. Print & Reset Actions */}
        <section className="rounded-2xl liquid-glass-card p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="box-print-all-button"
              disabled={hasErrors || pages.length === 0}
              onClick={() => onPrintBoxLabels('all')}
              className="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:h-10 text-sm font-semibold rounded-xl liquid-glass-cta disabled:cursor-not-allowed whitespace-nowrap cursor-pointer shadow-sm"
            >
              <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
              Print All ({pages.length} {pages.length === 1 ? 'page' : 'pages'})
            </button>

            <button
              type="button"
              data-testid="box-print-current-button"
              disabled={hasErrors || !activePageObj}
              onClick={() => onPrintBoxLabels('currentPage', safeCurrentPage)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 text-xs font-semibold rounded-xl liquid-glass-btn disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Print Page {safeCurrentPage}
            </button>

            <button
              type="button"
              data-testid="box-download-pdf-button"
              disabled={hasErrors || pages.length === 0}
              onClick={() => onPrintBoxLabels('all')}
              title="Opens print dialog — choose Save as PDF"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 text-xs font-semibold rounded-xl liquid-glass-btn disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Save as PDF
            </button>

            <button
              type="button"
              data-testid="box-reset-default-button"
              onClick={handleReset}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 text-xs font-semibold text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)] rounded-xl hover:bg-[var(--danger-hover)] hover:text-[var(--danger-text-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Reset to Default
            </button>
          </div>

          {resetFeedback && (
            <p className="mt-2.5 text-xs font-semibold text-[var(--success-text)] text-center">
              Box Labels settings restored to default configuration.
            </p>
          )}
        </section>
      </div>

      {/* Right Column: Live Scaled Exact Physical Preview */}
      <div className="lg:col-span-7 lg:sticky lg:top-20 min-w-0">
        <div className="rounded-2xl liquid-glass-panel p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--divider)]">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Live Box Label Preview
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                {geometry.paperSize}{' '}
                {geometry.orientation === 'landscape' ? 'Landscape' : 'Portrait'}{' '}
                ({geometry.pageWidthMm} × {geometry.pageHeightMm} mm) ·{' '}
                {totalBoxesCount} labels · {pages.length}{' '}
                {pages.length === 1 ? 'page' : 'pages'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Single Page vs All Pages toggle */}
              <div
                className="inline-flex items-center rounded-xl liquid-glass-segmented p-0.5"
                role="group"
                aria-label="Preview page mode"
              >
                <button
                  type="button"
                  data-testid="box-preview-mode-single"
                  aria-pressed={!previewAllPages}
                  onClick={() => setPreviewAllPages(false)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                    !previewAllPages
                      ? 'liquid-glass-cta shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Single Page
                </button>
                <button
                  type="button"
                  data-testid="box-preview-mode-all"
                  aria-pressed={previewAllPages}
                  onClick={() => setPreviewAllPages(true)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                    previewAllPages
                      ? 'liquid-glass-cta shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All Pages
                </button>
              </div>

              {/* Zoom controls */}
              <div
                className="inline-flex items-center rounded-xl liquid-glass-segmented p-0.5"
                role="group"
                aria-label="Zoom box label preview"
              >
                <button
                  type="button"
                  onClick={() =>
                    setZoomFactor((z) =>
                      Math.max(0.5, Number((z - 0.15).toFixed(2)))
                    )
                  }
                  disabled={zoomFactor <= 0.5}
                  aria-label="Zoom out box preview"
                  className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomFactor(1)}
                  className="px-1.5 text-[11px] font-semibold text-[var(--text-primary)] tabular-nums cursor-pointer"
                  title="Reset zoom to fit"
                >
                  {zoomFactor === 1 ? 'Fit' : `${Math.round(zoomFactor * 100)}%`}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoomFactor((z) =>
                      Math.min(1.75, Number((z + 0.15).toFixed(2)))
                    )
                  }
                  disabled={zoomFactor >= 1.75}
                  aria-label="Zoom in box preview"
                  className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Page Navigation Controls */}
          {!previewAllPages && pages.length > 0 && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                data-testid="box-prev-page-button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg liquid-glass-btn disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous Page
              </button>

              <span
                data-testid="box-page-indicator"
                className="text-xs font-semibold text-[var(--text-primary)] tabular-nums"
              >
                Page {safeCurrentPage} / {pages.length}
              </span>

              <button
                type="button"
                data-testid="box-next-page-button"
                disabled={safeCurrentPage >= pages.length}
                onClick={() =>
                  setCurrentPage(Math.min(pages.length, safeCurrentPage + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg liquid-glass-btn disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
              >
                Next Page
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Validation Notice when invalid settings are entered */}
          {hasErrors && (
            <div
              role="alert"
              className="mt-3 rounded-xl bg-[var(--warning-bg)] border border-[var(--warning-border)] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[var(--warning-text)]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Fix highlighted Box Labels settings on the left before printing or saving PDF.
              </span>
            </div>
          )}

          {/* Exact Scaled Sheet Stage */}
          <div
            ref={stageRef}
            className="mt-3.5 max-h-[760px] overflow-auto rounded-xl liquid-glass-stage p-3 sm:p-5"
          >
            <div className="flex flex-col items-center gap-6 min-w-full w-fit">
              {displayedPages.map((page) => (
                <div
                  key={page.pageNumber}
                  className="flex flex-col items-center gap-2"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                    <span>
                      Page {page.pageNumber} of {pages.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {page.items.length}{' '}
                      {page.items.length === 1 ? 'label' : 'labels'}
                    </span>
                  </div>

                  <div
                    style={{
                      width: `${pageWidthPx * effectiveScale}px`,
                      height: `${pageHeightPx * effectiveScale}px`,
                      backgroundColor: '#FFFFFF',
                    }}
                    className="relative overflow-hidden rounded-xs shadow-[0_18px_42px_rgba(15,23,42,0.28)] ring-1 ring-black/15 shrink-0"
                  >
                    <div
                      style={{
                        width: `${geometry.pageWidthMm}mm`,
                        height: `${geometry.pageHeightMm}mm`,
                        transform: `scale(${effectiveScale})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <BoxPageSheet
                        config={config}
                        page={page}
                        geometry={geometry}
                      />
                    </div>
                  </div>
                </div>
              ))}

              {previewAllPages &&
                pages.length > maxInitialAllPages &&
                !showAllBatchPages && (
                  <button
                    type="button"
                    onClick={() => setShowAllBatchPages(true)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl liquid-glass-btn cursor-pointer"
                  >
                    Show all {pages.length} pages ({pages.length - maxInitialAllPages} more)
                  </button>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
