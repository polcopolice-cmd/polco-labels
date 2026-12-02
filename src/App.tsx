import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Layers,
  Printer,
  Tag,
  Trash2,
} from 'lucide-react';
import { BulkPasteModal } from './components/BulkPasteModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OfferEntryManager } from './components/OfferEntryManager';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { PrintSheetRenderer } from './components/PrintSheetRenderer';
import { RackEntryManager } from './components/RackEntryManager';
import type {
  LabelSection,
  LabelSettings,
  OfferLabelEntry,
  PrintScope,
  RackLabelEntry,
} from './types/labels';
import { createDuplicatedOffer, createDuplicatedRack } from './utils/bulkImport';
import { isOfferEntryValid, isRackEntryValid } from './utils/formatting';
import { calculatePrintSummary } from './utils/pagination';
import {
  clearWorkspaceStorage,
  createEmptyOfferEntry,
  createEmptyRackEntry,
  loadWorkspaceState,
  saveWorkspaceState,
} from './utils/storage';

export default function App() {
  const initialState = useMemo(() => loadWorkspaceState(), []);

  const [activeSection, setActiveSection] = useState<LabelSection>('offer');
  const [offers, setOffers] = useState<OfferLabelEntry[]>(initialState.offers);
  const [racks, setRacks] = useState<RackLabelEntry[]>(initialState.racks);
  const [settings, setSettings] = useState<LabelSettings>(initialState.settings);

  const [printScope, setPrintScope] = useState<PrintScope>('all');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [bulkPasteOpen, setBulkPasteOpen] = useState(false);
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [printAlertMessage, setPrintAlertMessage] = useState<string | null>(null);

  useEffect(() => {
    saveWorkspaceState({
      offers,
      racks,
      settings,
      initialized: true,
    });
  }, [offers, racks, settings]);

  const allSummary = useMemo(
    () => calculatePrintSummary(offers, racks, 'all'),
    [offers, racks]
  );

  const offerSummary = useMemo(
    () => calculatePrintSummary(offers, racks, 'offer'),
    [offers, racks]
  );

  const rackSummary = useMemo(
    () => calculatePrintSummary(offers, racks, 'rack'),
    [offers, racks]
  );

  const hasInvalidOffers = useMemo(
    () => offers.some((o) => !isOfferEntryValid(o)),
    [offers]
  );

  const hasInvalidRacks = useMemo(
    () => racks.some((r) => !isRackEntryValid(r)),
    [racks]
  );

  const handleAddOffer = (): string => {
    const entry = createEmptyOfferEntry();
    setOffers((prev) => [...prev, entry]);
    setPrintAlertMessage(null);
    return entry.id;
  };

  const handleDuplicateOffer = (id: string): string | null => {
    const index = offers.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const copy = createDuplicatedOffer(offers[index]);
    setOffers((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return [...prev, copy];
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setPrintAlertMessage(null);
    return copy.id;
  };

  const handleBulkAddOffers = (newEntries: OfferLabelEntry[]) => {
    if (newEntries.length === 0) return;
    setOffers((prev) => [...prev, ...newEntries]);
    setPrintAlertMessage(null);
  };

  const handleUpdateOffer = (id: string, patch: Partial<OfferLabelEntry>) => {
    setOffers((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    setPrintAlertMessage(null);
  };

  const handleRemoveOffer = (id: string) => {
    setOffers((prev) => prev.filter((item) => item.id !== id));
    setPrintAlertMessage(null);
  };

  const handleAddRack = (): string => {
    const entry = createEmptyRackEntry();
    setRacks((prev) => [...prev, entry]);
    setPrintAlertMessage(null);
    return entry.id;
  };

  const handleDuplicateRack = (id: string): string | null => {
    const index = racks.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const copy = createDuplicatedRack(racks[index]);
    setRacks((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return [...prev, copy];
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setPrintAlertMessage(null);
    return copy.id;
  };

  const handleBulkAddRacks = (newEntries: RackLabelEntry[]) => {
    if (newEntries.length === 0) return;
    setRacks((prev) => [...prev, ...newEntries]);
    setPrintAlertMessage(null);
  };

  const handleUpdateRack = (id: string, patch: Partial<RackLabelEntry>) => {
    setRacks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    setPrintAlertMessage(null);
  };

  const handleRemoveRack = (id: string) => {
    setRacks((prev) => prev.filter((item) => item.id !== id));
    setPrintAlertMessage(null);
  };

  const validateForScope = (scope: PrintScope): boolean => {
    const includesOffers = scope === 'all' || scope === 'offer';
    const includesRacks = scope === 'all' || scope === 'rack';

    const targetOfferCount = includesOffers ? offers.length : 0;
    const targetRackCount = includesRacks ? racks.length : 0;

    if (targetOfferCount + targetRackCount === 0) {
      setPrintAlertMessage(
        scope === 'offer'
          ? 'Add at least one Offer Price Label before printing.'
          : scope === 'rack'
            ? 'Add at least one Rack Price Label before printing.'
            : 'Add at least one Offer or Rack Price Label before printing.'
      );
      return false;
    }

    const offerError = includesOffers && hasInvalidOffers;
    const rackError = includesRacks && hasInvalidRacks;

    if (offerError || rackError) {
      setShowAllErrors(true);
      if (offerError && !rackError) {
        setActiveSection('offer');
        setPrintAlertMessage(
          'Complete all required Offer Price Label fields (WAS Price, NOW Price, and Expiry Date) before printing.'
        );
      } else if (rackError && !offerError) {
        setActiveSection('rack');
        setPrintAlertMessage(
          'Complete all required Rack Price fields before printing.'
        );
      } else {
        setPrintAlertMessage(
          'Complete all highlighted required price and expiry fields before printing.'
        );
      }
      return false;
    }

    setPrintAlertMessage(null);
    return true;
  };

  const triggerPrint = (scope: PrintScope) => {
    if (!validateForScope(scope)) return;
    setPrintScope(scope);
    setTimeout(() => {
      window.print();
    }, 60);
  };

  const openPrintPreview = (scope: PrintScope) => {
    setPrintScope(scope);
    setPreviewOpen(true);
  };

  const handleConfirmClearAll = () => {
    setOffers([]);
    setRacks([]);
    setShowAllErrors(false);
    setPrintAlertMessage(null);
    clearWorkspaceStorage();
    setConfirmClearOpen(false);
  };

  const previewHasValidationError =
    (printScope === 'all' && (hasInvalidOffers || hasInvalidRacks)) ||
    (printScope === 'offer' && hasInvalidOffers) ||
    (printScope === 'rack' && hasInvalidRacks);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Top Bar Contract: 3 zones (Wordmark — Nav Links — Primary CTA) */}
      <header className="bg-white border-b border-slate-200 no-print">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            POLCO
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setActiveSection('offer')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                activeSection === 'offer'
                  ? 'text-slate-900 border-b-2 border-[#D91A22]'
                  : ''
              }`}
            >
              Offer Labels
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('rack')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                activeSection === 'rack'
                  ? 'text-slate-900 border-b-2 border-slate-900'
                  : ''
              }`}
            >
              Rack Labels
            </button>
            <button
              type="button"
              onClick={() =>
                openPrintPreview(activeSection === 'offer' ? 'offer' : 'rack')
              }
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Print Preview
            </button>
            <a
              href="#a4-print-guide"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              A4 Print Guide
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => triggerPrint(offers.length > 0 && racks.length > 0 ? 'all' : activeSection)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              {offers.length > 0 && racks.length > 0
                ? `Print All Labels (${allSummary.totalPages}p)`
                : activeSection === 'offer'
                  ? `Print Offer Labels (${offerSummary.totalPages}p)`
                  : `Print Rack Labels (${rackSummary.totalPages}p)`}
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Workspace */}
      <main
        id="top"
        className="flex-1 mx-auto w-full max-w-[1360px] px-4 sm:px-8 py-8 no-print"
      >
        {/* Main Title & Section Navigation Cards */}
        <section aria-labelledby="dashboard-heading">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1
                id="dashboard-heading"
                className="text-2xl sm:text-3xl font-extrabold tracking-normal text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                POLCO PRICE LABEL GENERATOR
              </h1>
              <p className="mt-1.5 text-base text-slate-600">
                Generate and print retail price labels.
              </p>
            </div>

            {/* Live Totals Summary */}
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <span className="block text-xs text-slate-500">Total Labels</span>
                <span
                  data-testid="total-labels-count"
                  className="text-xl font-bold text-slate-900 tabular-nums"
                >
                  {allSummary.totalLabels}
                </span>
              </div>
              <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
              <div>
                <span className="block text-xs text-slate-500">A4 Pages (All)</span>
                <span
                  data-testid="total-pages-count"
                  className="text-xl font-bold text-slate-900 tabular-nums"
                >
                  {allSummary.totalPages}
                </span>
              </div>
              <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
              <div>
                <span className="block text-xs text-slate-500">Offer / Rack</span>
                <span className="text-xl font-bold text-slate-900 tabular-nums">
                  {offers.length} / {racks.length}
                </span>
              </div>
            </div>
          </div>

          {/* Two Large Section Switcher Options */}
          <div
            className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            role="tablist"
            aria-label="Label types"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'offer'}
              onClick={() => setActiveSection('offer')}
              className={`group flex items-center justify-between gap-4 rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                activeSection === 'offer'
                  ? 'bg-white border-[#D91A22] ring-2 ring-[#D91A22]/15'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    activeSection === 'offer'
                      ? 'bg-[#D91A22] text-white'
                      : 'bg-red-50 text-[#D91A22]'
                  }`}
                >
                  <Tag className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="block text-base font-extrabold tracking-normal text-slate-900">
                    OFFER PRICE LABELS
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600 tabular-nums">
                    2&quot; × 3&quot; · Red &amp; White · 9 per A4 page
                  </span>
                </div>
              </div>
              <span className="text-lg font-bold text-slate-900 tabular-nums shrink-0">
                {offers.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'rack'}
              onClick={() => setActiveSection('rack')}
              className={`group flex items-center justify-between gap-4 rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                activeSection === 'rack'
                  ? 'bg-white border-slate-900 ring-2 ring-slate-900/15'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    activeSection === 'rack'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-900'
                  }`}
                >
                  <Layers className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="block text-base font-extrabold tracking-normal text-slate-900">
                    RACK PRICE LABELS
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600 tabular-nums">
                    1.5&quot; × 1&quot; · Black &amp; White · 40 per A4 page
                  </span>
                </div>
              </div>
              <span className="text-lg font-bold text-slate-900 tabular-nums shrink-0">
                {racks.length}
              </span>
            </button>
          </div>

          {/* Print & Formatting Toolbar */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => openPrintPreview('all')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Print Preview
              </button>

              <button
                type="button"
                onClick={() => triggerPrint('offer')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#D91A22] bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print Offer Labels ({offerSummary.totalPages} {offerSummary.totalPages === 1 ? 'page' : 'pages'})
              </button>

              <button
                type="button"
                onClick={() => triggerPrint('rack')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print Rack Labels ({rackSummary.totalPages} {rackSummary.totalPages === 1 ? 'page' : 'pages'})
              </button>

              {offers.length > 0 && racks.length > 0 && (
                <button
                  type="button"
                  onClick={() => triggerPrint('all')}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print All Labels ({allSummary.totalPages} {allSummary.totalPages === 1 ? 'page' : 'pages'})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={settings.showCurrencySymbol}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      showCurrencySymbol: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                Show MVR
              </label>

              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={settings.showCutGuides}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      showCutGuides: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                Cut Guides
              </label>

              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                disabled={offers.length === 0 && racks.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-red-700 bg-white border border-slate-200 rounded-lg hover:bg-red-50 hover:border-red-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear All Entries
              </button>
            </div>
          </div>

          {/* Validation Alert Banner */}
          {printAlertMessage && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 flex items-center justify-between gap-3 text-sm text-red-900"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>{printAlertMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setPrintAlertMessage(null)}
                className="text-xs font-semibold text-red-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </section>

        {/* Active Label Section Workspace */}
        <section className="mt-8" aria-label="Label entry workspace">
          {activeSection === 'offer' ? (
            <OfferEntryManager
              offers={offers}
              settings={settings}
              showAllErrors={showAllErrors}
              onAddOffer={handleAddOffer}
              onDuplicateOffer={handleDuplicateOffer}
              onUpdateOffer={handleUpdateOffer}
              onRemoveOffer={handleRemoveOffer}
              onOpenBulkPaste={() => setBulkPasteOpen(true)}
            />
          ) : (
            <RackEntryManager
              racks={racks}
              settings={settings}
              showAllErrors={showAllErrors}
              onAddRack={handleAddRack}
              onDuplicateRack={handleDuplicateRack}
              onUpdateRack={handleUpdateRack}
              onRemoveRack={handleRemoveRack}
              onOpenBulkPaste={() => setBulkPasteOpen(true)}
            />
          )}
        </section>

        {/* A4 Printing Accuracy Guide */}
        <section
          id="a4-print-guide"
          className="mt-12 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-base font-semibold text-slate-900">
            A4 Exact-Dimension Printing Settings
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            To print Offer Labels at exactly 2&quot; × 3&quot; and Rack Labels at exactly 1.5&quot; × 1&quot; on A4 paper in Chrome or Edge on Windows:
          </p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="border-t border-slate-100 pt-3">
              <span className="block text-xs font-medium text-slate-500">Paper Size</span>
              <span className="mt-0.5 block font-semibold text-slate-900">
                A4 (210mm × 297mm)
              </span>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <span className="block text-xs font-medium text-slate-500">Scale</span>
              <span className="mt-0.5 block font-semibold text-slate-900">
                100% (Actual Size / Default)
              </span>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <span className="block text-xs font-medium text-slate-500">Margins</span>
              <span className="mt-0.5 block font-semibold text-slate-900">
                None (10mm built into sheet)
              </span>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <span className="block text-xs font-medium text-slate-500">Options</span>
              <span className="mt-0.5 block font-semibold text-slate-900">
                Enable Background graphics
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Interactive A4 Print Preview Modal */}
      <PrintPreviewModal
        open={previewOpen}
        offers={offers}
        racks={racks}
        scope={printScope}
        settings={settings}
        hasValidationError={previewHasValidationError}
        onChangeScope={setPrintScope}
        onPrint={(scope) => {
          setPreviewOpen(false);
          triggerPrint(scope);
        }}
        onClose={() => setPreviewOpen(false)}
      />

      {/* Clear All Confirmation Modal */}
      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all label entries?"
        description="This will remove all Offer Price Labels and Rack Price Labels from this workspace and clear saved browser data. This action cannot be undone."
        confirmLabel="Clear All Entries"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />

      {/* Bulk Paste Multi-Product Modal */}
      <BulkPasteModal
        open={bulkPasteOpen}
        mode={activeSection}
        onAddOffers={handleBulkAddOffers}
        onAddRacks={handleBulkAddRacks}
        onClose={() => setBulkPasteOpen(false)}
      />

      {/* Exact Physical A4 Print Layout (visible only during printing) */}
      <PrintSheetRenderer
        offers={offers}
        racks={racks}
        scope={printScope}
        settings={settings}
      />
    </div>
  );
}
