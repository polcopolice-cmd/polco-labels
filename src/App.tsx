import React, { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertCircle,
  Eye,
  Layers,
  Package,
  Percent,
  Printer,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AmbientGradientBackdrop } from './components/AmbientGradientBackdrop';
import { BoxLabelPrintRenderer } from './components/BoxLabelPrintRenderer';
import { BoxLabelWorkspace } from './components/BoxLabelWorkspace';
import { BulkPasteModal } from './components/BulkPasteModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DiscountRackEntryManager } from './components/DiscountRackEntryManager';
import { NewArrivalEntryManager } from './components/NewArrivalEntryManager';
import { OfferEntryManager } from './components/OfferEntryManager';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { PrintSheetRenderer } from './components/PrintSheetRenderer';
import { RackEntryManager } from './components/RackEntryManager';
import { TemplatesMenu } from './components/TemplatesMenu';
import { ThemeToggle } from './components/ThemeToggle';
import type {
  DiscountRackLabelEntry,
  DiscountRackSize,
  LabelSection,
  LabelSettings,
  LabelTemplate,
  NewArrivalLabelEntry,
  OfferLabelEntry,
  PrintScope,
  RackLabelEntry,
} from './types/labels';
import {
  createDuplicatedDiscountRack,
  createDuplicatedNewArrival,
  createDuplicatedOffer,
  createDuplicatedRack,
} from './utils/bulkImport';
import {
  isDiscountRackEntryValid,
  isNewArrivalEntryValid,
  isOfferEntryValid,
  isRackEntryValid,
} from './utils/formatting';
import {
  calculatePrintSummary,
  getDiscountRackA4Spec,
} from './utils/pagination';
import {
  clearWorkspaceStorage,
  createEmptyDiscountRackEntry,
  createEmptyNewArrivalEntry,
  createEmptyOfferEntry,
  createEmptyRackEntry,
  loadWorkspaceState,
  saveWorkspaceState,
} from './utils/storage';
import {
  cloneTemplateWorkspace,
  deleteTemplateFromList,
  loadSavedTemplates,
  persistSavedTemplates,
  saveTemplateToList,
} from './utils/templates';

import {
  applyThemeToDocument,
  loadSavedTheme,
  persistTheme,
  type ThemeMode,
} from './utils/theme';
import {
  buildBoxLabelPages,
  calculateBoxPageGeometry,
  createDefaultBoxLabelConfig,
  isBoxLabelConfigValid,
  loadBoxLabelConfig,
  saveBoxLabelConfig,
  type BoxLabelConfig,
} from './utils/boxLabels';

export default function App() {
  const initialState = useMemo(() => loadWorkspaceState(), []);
  const initialTemplates = useMemo(() => loadSavedTemplates(), []);
  const initialTheme = useMemo(() => loadSavedTheme(), []);
  const initialBoxConfig = useMemo(() => loadBoxLabelConfig(), []);

  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [activeSection, setActiveSection] = useState<LabelSection>('offer');
  const [offers, setOffers] = useState<OfferLabelEntry[]>(initialState.offers);
  const [racks, setRacks] = useState<RackLabelEntry[]>(initialState.racks);
  const [newArrivals, setNewArrivals] = useState<NewArrivalLabelEntry[]>(
    initialState.newArrivals
  );
  const [discountRacks, setDiscountRacks] = useState<DiscountRackLabelEntry[]>(
    initialState.discountRacks
  );
  const [settings, setSettings] = useState<LabelSettings>(initialState.settings);
  const [templates, setTemplates] = useState<LabelTemplate[]>(initialTemplates);
  const [boxConfig, setBoxConfig] = useState<BoxLabelConfig>(initialBoxConfig);

  const [printScope, setPrintScope] = useState<PrintScope>('all');
  const [printMode, setPrintMode] = useState<'price' | 'box'>('price');
  const [boxPrintTarget, setBoxPrintTarget] = useState<{
    mode: 'all' | 'currentPage';
    pageNumber: number;
  }>({ mode: 'all', pageNumber: 1 });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [bulkPasteOpen, setBulkPasteOpen] = useState(false);
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [printAlertMessage, setPrintAlertMessage] = useState<string | null>(null);

  useEffect(() => {
    applyThemeToDocument(theme);
    persistTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveWorkspaceState({
      offers,
      racks,
      newArrivals,
      discountRacks,
      settings,
      initialized: true,
    });
  }, [offers, racks, newArrivals, discountRacks, settings]);

  useEffect(() => {
    persistSavedTemplates(templates);
  }, [templates]);

  useEffect(() => {
    saveBoxLabelConfig(boxConfig);
  }, [boxConfig]);

  useEffect(() => {
    const nextMode = activeSection === 'box' ? 'box' : 'price';
    setPrintMode(nextMode);
    if (nextMode === 'box') {
      setBoxPrintTarget({ mode: 'all', pageNumber: 1 });
    }
  }, [activeSection]);

  useEffect(() => {
    document.documentElement.setAttribute('data-print-mode', printMode);
  }, [printMode]);

  const discountRackSize: DiscountRackSize =
    settings.discountRackSize === '3x2' ? '3x2' : '2x3';
  const discountRackSpec = getDiscountRackA4Spec(discountRackSize);

  const allSummary = useMemo(
    () =>
      calculatePrintSummary(
        offers,
        racks,
        'all',
        newArrivals,
        discountRacks,
        discountRackSize
      ),
    [offers, racks, newArrivals, discountRacks, discountRackSize]
  );

  const offerSummary = useMemo(
    () => calculatePrintSummary(offers, racks, 'offer', newArrivals, discountRacks),
    [offers, racks, newArrivals, discountRacks]
  );

  const rackSummary = useMemo(
    () => calculatePrintSummary(offers, racks, 'rack', newArrivals, discountRacks),
    [offers, racks, newArrivals, discountRacks]
  );

  const newArrivalSummary = useMemo(
    () =>
      calculatePrintSummary(offers, racks, 'newArrival', newArrivals, discountRacks),
    [offers, racks, newArrivals, discountRacks]
  );

  const discountRackSummary = useMemo(
    () =>
      calculatePrintSummary(
        offers,
        racks,
        'discountRack',
        newArrivals,
        discountRacks,
        discountRackSize
      ),
    [offers, racks, newArrivals, discountRacks, discountRackSize]
  );

  const hasInvalidOffers = useMemo(
    () => offers.some((o) => !isOfferEntryValid(o)),
    [offers]
  );

  const hasInvalidRacks = useMemo(
    () => racks.some((r) => !isRackEntryValid(r)),
    [racks]
  );

  const hasInvalidNewArrivals = useMemo(
    () => newArrivals.some((a) => !isNewArrivalEntryValid(a)),
    [newArrivals]
  );

  const hasInvalidDiscountRacks = useMemo(
    () => discountRacks.some((d) => !isDiscountRackEntryValid(d)),
    [discountRacks]
  );

  const nonEmptyTypesCount =
    (offers.length > 0 ? 1 : 0) +
    (racks.length > 0 ? 1 : 0) +
    (newArrivals.length > 0 ? 1 : 0) +
    (discountRacks.length > 0 ? 1 : 0);

  const hasAnyEntries =
    offers.length > 0 ||
    racks.length > 0 ||
    newArrivals.length > 0 ||
    discountRacks.length > 0;

  const boxGeometry = useMemo(
    () => calculateBoxPageGeometry(boxConfig),
    [boxConfig]
  );
  const boxPages = useMemo(() => buildBoxLabelPages(boxConfig), [boxConfig]);
  const isBoxConfigValid = useMemo(
    () => isBoxLabelConfigValid(boxConfig),
    [boxConfig]
  );
  const boxTotalLabels = useMemo(
    () => boxPages.reduce((sum, p) => sum + p.items.length, 0),
    [boxPages]
  );
  const boxPrintPages = useMemo(() => {
    if (boxPrintTarget.mode === 'currentPage') {
      const target = boxPages.find(
        (p) => p.pageNumber === boxPrintTarget.pageNumber
      );
      return target ? [target] : boxPages.slice(0, 1);
    }
    return boxPages;
  }, [boxPages, boxPrintTarget]);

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

  const handleAddNewArrival = (): string => {
    const entry = createEmptyNewArrivalEntry();
    setNewArrivals((prev) => [...prev, entry]);
    setPrintAlertMessage(null);
    return entry.id;
  };

  const handleDuplicateNewArrival = (id: string): string | null => {
    const index = newArrivals.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const copy = createDuplicatedNewArrival(newArrivals[index]);
    setNewArrivals((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return [...prev, copy];
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setPrintAlertMessage(null);
    return copy.id;
  };

  const handleBulkAddNewArrivals = (newEntries: NewArrivalLabelEntry[]) => {
    if (newEntries.length === 0) return;
    setNewArrivals((prev) => [...prev, ...newEntries]);
    setPrintAlertMessage(null);
  };

  const handleUpdateNewArrival = (
    id: string,
    patch: Partial<NewArrivalLabelEntry>
  ) => {
    setNewArrivals((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    setPrintAlertMessage(null);
  };

  const handleRemoveNewArrival = (id: string) => {
    setNewArrivals((prev) => prev.filter((item) => item.id !== id));
    setPrintAlertMessage(null);
  };

  const handleAddDiscountRack = (): string => {
    const entry = createEmptyDiscountRackEntry();
    setDiscountRacks((prev) => [...prev, entry]);
    setPrintAlertMessage(null);
    return entry.id;
  };

  const handleDuplicateDiscountRack = (id: string): string | null => {
    const index = discountRacks.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const copy = createDuplicatedDiscountRack(discountRacks[index]);
    setDiscountRacks((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return [...prev, copy];
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setPrintAlertMessage(null);
    return copy.id;
  };

  const handleBulkAddDiscountRacks = (newEntries: DiscountRackLabelEntry[]) => {
    if (newEntries.length === 0) return;
    setDiscountRacks((prev) => [...prev, ...newEntries]);
    setPrintAlertMessage(null);
  };

  const handleUpdateDiscountRack = (
    id: string,
    patch: Partial<DiscountRackLabelEntry>
  ) => {
    setDiscountRacks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    setPrintAlertMessage(null);
  };

  const handleRemoveDiscountRack = (id: string) => {
    setDiscountRacks((prev) => prev.filter((item) => item.id !== id));
    setPrintAlertMessage(null);
  };

  const handleChangeDiscountRackSize = (nextSize: DiscountRackSize) => {
    setSettings((prev) => ({
      ...prev,
      discountRackSize: nextSize,
    }));
  };

  const validateForScope = (scope: PrintScope): boolean => {
    const includesOffers = scope === 'all' || scope === 'offer';
    const includesRacks = scope === 'all' || scope === 'rack';
    const includesNewArrivals = scope === 'all' || scope === 'newArrival';
    const includesDiscountRacks = scope === 'all' || scope === 'discountRack';

    const targetOfferCount = includesOffers ? offers.length : 0;
    const targetRackCount = includesRacks ? racks.length : 0;
    const targetNewArrivalCount = includesNewArrivals ? newArrivals.length : 0;
    const targetDiscountRackCount = includesDiscountRacks
      ? discountRacks.length
      : 0;

    if (
      targetOfferCount +
        targetRackCount +
        targetNewArrivalCount +
        targetDiscountRackCount ===
      0
    ) {
      setPrintAlertMessage(
        scope === 'offer'
          ? 'Add at least one Offer Price Label before printing.'
          : scope === 'rack'
            ? 'Add at least one Rack Price Label before printing.'
            : scope === 'newArrival'
              ? 'Add at least one New Arrival Label before printing.'
              : scope === 'discountRack'
                ? 'Add at least one Discount Rack Label before printing.'
                : 'Add at least one label before printing.'
      );
      return false;
    }

    const offerError = includesOffers && hasInvalidOffers;
    const rackError = includesRacks && hasInvalidRacks;
    const newArrivalError = includesNewArrivals && hasInvalidNewArrivals;
    const discountRackError = includesDiscountRacks && hasInvalidDiscountRacks;

    if (offerError || rackError || newArrivalError || discountRackError) {
      setShowAllErrors(true);
      const errorTypeCount =
        (offerError ? 1 : 0) +
        (rackError ? 1 : 0) +
        (newArrivalError ? 1 : 0) +
        (discountRackError ? 1 : 0);

      if (errorTypeCount === 1 && offerError) {
        setActiveSection('offer');
        setPrintAlertMessage(
          'Complete all required Offer Price Label fields (WAS Price and NOW Price) before printing.'
        );
      } else if (errorTypeCount === 1 && rackError) {
        setActiveSection('rack');
        setPrintAlertMessage(
          'Complete all required Rack Price fields before printing.'
        );
      } else if (errorTypeCount === 1 && newArrivalError) {
        setActiveSection('newArrival');
        setPrintAlertMessage(
          'Complete all required New Arrival Price fields before printing.'
        );
      } else if (errorTypeCount === 1 && discountRackError) {
        setActiveSection('discountRack');
        setPrintAlertMessage(
          'Complete all required Discount Rack Price and valid Percentage (0–100%) fields before printing.'
        );
      } else {
        setPrintAlertMessage(
          'Complete all highlighted required price fields before printing.'
        );
      }
      return false;
    }

    setPrintAlertMessage(null);
    return true;
  };

  const triggerPrint = (scope: PrintScope) => {
    if (!validateForScope(scope)) return;
    flushSync(() => {
      setPrintMode('price');
      setPrintScope(scope);
      document.documentElement.setAttribute('data-print-mode', 'price');
    });
    try {
      window.print();
    } catch {
      setPrintAlertMessage(
        'Your browser or a browser security extension blocked the print dialog in this preview. Allowlist this site in your extension, open the app directly, or press Ctrl+P / Cmd+P to print.'
      );
    }
  };

  const handlePrintBoxLabels = (
    mode: 'all' | 'currentPage',
    pageNumber = 1
  ) => {
    if (!isBoxConfigValid || boxPages.length === 0) {
      setActiveSection('box');
      setPrintAlertMessage(
        'Fix highlighted Box Labels settings before printing or saving PDF.'
      );
      return;
    }
    setPrintAlertMessage(null);
    flushSync(() => {
      setPrintMode('box');
      setBoxPrintTarget({ mode, pageNumber });
      document.documentElement.setAttribute('data-print-mode', 'box');
    });
    try {
      window.print();
    } catch {
      setPrintAlertMessage(
        'Your browser or a browser security extension blocked the print dialog in this preview. Allowlist this site in your extension, open the app directly, or press Ctrl+P / Cmd+P to print.'
      );
    }
  };

  const openPrintPreview = (scope: PrintScope) => {
    setPrintScope(scope);
    setPreviewOpen(true);
  };

  const handleConfirmClearAll = () => {
    setOffers([]);
    setRacks([]);
    setNewArrivals([]);
    setDiscountRacks([]);
    setShowAllErrors(false);
    setPrintAlertMessage(null);
    clearWorkspaceStorage();
    setConfirmClearOpen(false);
  };

  const handleSaveTemplate = (name: string) => {
    const result = saveTemplateToList(templates, name, {
      offers,
      racks,
      newArrivals,
      discountRacks,
      settings,
    });
    setTemplates(result.templates);
    return { replaced: result.replaced, saved: result.saved };
  };

  const handleLoadTemplate = (template: LabelTemplate) => {
    const cloned = cloneTemplateWorkspace(template);
    setOffers(cloned.offers);
    setRacks(cloned.racks);
    setNewArrivals(cloned.newArrivals);
    setDiscountRacks(cloned.discountRacks);
    setSettings(cloned.settings);
    setShowAllErrors(false);
    setPrintAlertMessage(null);
    if (
      cloned.offers.length > 0 &&
      cloned.racks.length === 0 &&
      cloned.newArrivals.length === 0 &&
      cloned.discountRacks.length === 0
    ) {
      setActiveSection('offer');
    } else if (
      cloned.racks.length > 0 &&
      cloned.offers.length === 0 &&
      cloned.newArrivals.length === 0 &&
      cloned.discountRacks.length === 0
    ) {
      setActiveSection('rack');
    } else if (
      cloned.newArrivals.length > 0 &&
      cloned.offers.length === 0 &&
      cloned.racks.length === 0 &&
      cloned.discountRacks.length === 0
    ) {
      setActiveSection('newArrival');
    } else if (
      cloned.discountRacks.length > 0 &&
      cloned.offers.length === 0 &&
      cloned.racks.length === 0 &&
      cloned.newArrivals.length === 0
    ) {
      setActiveSection('discountRack');
    }
  };

  const handleDeleteTemplate = (id: string) => {
    setTemplates((prev) => deleteTemplateFromList(prev, id));
  };

  const previewHasValidationError =
    (printScope === 'all' &&
      (hasInvalidOffers ||
        hasInvalidRacks ||
        hasInvalidNewArrivals ||
        hasInvalidDiscountRacks)) ||
    (printScope === 'offer' && hasInvalidOffers) ||
    (printScope === 'rack' && hasInvalidRacks) ||
    (printScope === 'newArrival' && hasInvalidNewArrivals) ||
    (printScope === 'discountRack' && hasInvalidDiscountRacks);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col text-[var(--text-primary)] max-md:overflow-x-hidden">
        {/* Live Animated Blurred Gradient Background (UI only) */}
        <AmbientGradientBackdrop theme={theme} />

        {/* Top Bar Contract: 3 zones (Wordmark — Nav Links — Theme Toggle & Primary CTA) */}
        <header className="sticky top-0 z-30 liquid-glass-header no-print">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-8 h-16 flex items-center justify-between gap-2.5 sm:gap-8">
            <a
              href="#top"
              className="text-lg font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              POLCO
            </a>

            <nav
              aria-label="Primary sections"
              className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-[var(--text-muted)]"
            >
              <button
                type="button"
                onClick={() => setActiveSection('offer')}
                className={`hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  activeSection === 'offer'
                    ? 'text-[var(--text-primary)] border-[#E1262F]'
                    : 'border-transparent'
                }`}
              >
                Offer Labels
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('rack')}
                className={`hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  activeSection === 'rack'
                    ? 'text-[var(--text-primary)] border-[var(--text-primary)]'
                    : 'border-transparent'
                }`}
              >
                Rack Labels
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('newArrival')}
                className={`hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  activeSection === 'newArrival'
                    ? 'text-[var(--text-primary)] border-[#FACC15]'
                    : 'border-transparent'
                }`}
              >
                New Arrivals
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('discountRack')}
                className={`hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  activeSection === 'discountRack'
                    ? 'text-[var(--text-primary)] border-[#D91A22]'
                    : 'border-transparent'
                }`}
              >
                Discount Rack
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('box')}
                className={`hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  activeSection === 'box'
                    ? 'text-[var(--text-primary)] border-[var(--text-primary)]'
                    : 'border-transparent'
                }`}
              >
                Box Labels
              </button>
              {activeSection !== 'box' && (
                <button
                  type="button"
                  onClick={() => openPrintPreview(activeSection)}
                  className="hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 border-transparent"
                >
                  Print Preview
                </button>
              )}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <ThemeToggle
                theme={theme}
                onToggle={() =>
                  setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
                }
              />
              <button
                type="button"
                onClick={() =>
                  activeSection === 'box'
                    ? handlePrintBoxLabels('all')
                    : triggerPrint(nonEmptyTypesCount >= 2 ? 'all' : activeSection)
                }
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] sm:min-h-0 sm:h-10 text-xs sm:text-sm font-semibold rounded-xl liquid-glass-cta whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                {activeSection === 'box'
                  ? `Print Box (${boxPages.length}p)`
                  : nonEmptyTypesCount >= 2
                    ? `Print All (${allSummary.totalPages}p)`
                    : activeSection === 'offer'
                      ? `Print Offer (${offerSummary.totalPages}p)`
                      : activeSection === 'rack'
                        ? `Print Rack (${rackSummary.totalPages}p)`
                        : activeSection === 'newArrival'
                          ? `Print New (${newArrivalSummary.totalPages}p)`
                          : `Print Discount (${discountRackSummary.totalPages}p)`}
              </button>
            </div>
          </div>
        </header>

        {/* Main Dashboard Workspace */}
        <main
          id="top"
          className="flex-1 mx-auto w-full max-w-[1360px] px-4 sm:px-8 py-6 sm:py-8 no-print min-w-0"
        >
          {/* Main Title & Section Navigation Cards */}
          <section aria-labelledby="dashboard-heading" className="relative z-20">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
              <div className="min-w-0">
                <h1
                  id="dashboard-heading"
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]"
                  style={{ textWrap: 'balance' }}
                >
                  POLCO Price Label Generator
                </h1>
              </div>

              {/* Live Totals Summary */}
              <div className="grid grid-cols-2 gap-2 sm:gap-6 rounded-2xl liquid-glass-card px-3.5 py-3 sm:px-5 sm:py-3.5 sm:flex sm:items-center text-sm shrink-0">
                <div className="text-center sm:text-left">
                  <span className="block text-[10.5px] sm:text-xs text-[var(--text-muted)] whitespace-nowrap">
                    {activeSection === 'box' ? 'Box Labels' : 'Total Labels'}
                  </span>
                  <span
                    data-testid="total-labels-count"
                    className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tabular-nums"
                  >
                    {activeSection === 'box' ? boxTotalLabels : allSummary.totalLabels}
                  </span>
                </div>
                <div className="hidden sm:block h-8 w-px bg-[var(--divider)]" aria-hidden="true" />
                <div className="text-center sm:text-left">
                  <span className="block text-[10.5px] sm:text-xs text-[var(--text-muted)] whitespace-nowrap">
                    {activeSection === 'box'
                      ? `${boxConfig.paperSize} Pages`
                      : 'A4 Pages (All)'}
                  </span>
                  <span
                    data-testid="total-pages-count"
                    className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tabular-nums"
                  >
                    {activeSection === 'box' ? boxPages.length : allSummary.totalPages}
                  </span>
                </div>
              </div>
            </div>

            {/* Five Section Switcher Options */}
            <div
              className="mt-5 sm:mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5"
              role="tablist"
              aria-label="Label types"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'offer'}
                onClick={() => setActiveSection('offer')}
                className={`group flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4 text-left transition-transform duration-150 cursor-pointer min-w-0 active:scale-[0.995] liquid-glass-card ${
                  activeSection === 'offer'
                    ? 'border-[#E1262F]/60 ring-1 ring-[#E1262F]/25'
                    : 'hover:border-[var(--glass-border-hover)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 ${
                      activeSection === 'offer'
                        ? 'bg-[#E1262F] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_20px_-6px_rgba(225,38,47,0.6)]'
                        : 'bg-[var(--accent-offer-soft)] border border-[var(--accent-offer-border)] text-[var(--accent-offer-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    }`}
                  >
                    <Tag className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-[13px] font-extrabold tracking-normal text-[var(--text-primary)]">
                      OFFER PRICE LABELS
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--text-muted)] tabular-nums">
                      2&quot; × 3&quot; · Red &amp; White · 9/page
                    </span>
                  </div>
                </div>
                <span className="text-base sm:text-lg font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                  {offers.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'rack'}
                onClick={() => setActiveSection('rack')}
                className={`group flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4 text-left transition-transform duration-150 cursor-pointer min-w-0 active:scale-[0.995] liquid-glass-card ${
                  activeSection === 'rack'
                    ? 'border-[var(--text-primary)]/40 ring-1 ring-[var(--text-primary)]/15'
                    : 'hover:border-[var(--glass-border-hover)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 ${
                      activeSection === 'rack'
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-6px_rgba(15,23,42,0.35)]'
                        : 'liquid-glass-chip text-[var(--text-secondary)]'
                    }`}
                  >
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-[13px] font-extrabold tracking-normal text-[var(--text-primary)]">
                      RACK PRICE LABELS
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--text-muted)] tabular-nums">
                      1.5&quot; × 1&quot; · B&amp;W · 40/page
                    </span>
                  </div>
                </div>
                <span className="text-base sm:text-lg font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                  {racks.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'newArrival'}
                onClick={() => setActiveSection('newArrival')}
                className={`group flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4 text-left transition-transform duration-150 cursor-pointer min-w-0 active:scale-[0.995] liquid-glass-card ${
                  activeSection === 'newArrival'
                    ? 'border-[#FACC15]/70 ring-1 ring-[#FACC15]/30'
                    : 'hover:border-[var(--glass-border-hover)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 ${
                      activeSection === 'newArrival'
                        ? 'bg-[#0B1F4D] text-[#FACC15] border border-[#FACC15]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_20px_-6px_rgba(11,31,77,0.65)]'
                        : 'bg-[#0B1F4D]/85 border border-[#FACC15]/40 text-[#FACC15] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    }`}
                  >
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-[13px] font-extrabold tracking-normal text-[var(--text-primary)]">
                      NEW ARRIVAL LABELS
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--text-muted)] tabular-nums">
                      2&quot; × 2&quot; · Navy &amp; Gold · 15/page
                    </span>
                  </div>
                </div>
                <span className="text-base sm:text-lg font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                  {newArrivals.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'discountRack'}
                onClick={() => setActiveSection('discountRack')}
                className={`group flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4 text-left transition-transform duration-150 cursor-pointer min-w-0 active:scale-[0.995] liquid-glass-card ${
                  activeSection === 'discountRack'
                    ? 'border-[#FACC15]/80 ring-1 ring-[#D91A22]/35'
                    : 'hover:border-[var(--glass-border-hover)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 ${
                      activeSection === 'discountRack'
                        ? 'bg-[#FACC15] text-[#D91A22] border-2 border-[#D91A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_20px_-6px_rgba(250,204,21,0.45)]'
                        : 'bg-[#FACC15]/90 border border-[#D91A22]/60 text-[#D91A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                    }`}
                  >
                    <Percent className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-[13px] font-extrabold tracking-normal text-[var(--text-primary)]">
                      DISCOUNT RACK LABELS
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--text-muted)] tabular-nums">
                      {discountRackSpec.label} · Yellow &amp; Red · {discountRackSpec.perPage}/page
                    </span>
                  </div>
                </div>
                <span className="text-base sm:text-lg font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                  {discountRacks.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                data-testid="tab-box-labels"
                aria-selected={activeSection === 'box'}
                onClick={() => setActiveSection('box')}
                className={`group flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4 text-left transition-transform duration-150 cursor-pointer min-w-0 active:scale-[0.995] liquid-glass-card ${
                  activeSection === 'box'
                    ? 'border-[var(--text-primary)]/50 ring-1 ring-[var(--text-primary)]/20'
                    : 'hover:border-[var(--glass-border-hover)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 ${
                      activeSection === 'box'
                        ? 'bg-white text-[#0F172A] border-2 border-[#0F172A] shadow-sm'
                        : 'bg-white/90 text-[#0F172A] border border-slate-400/60'
                    }`}
                  >
                    <Package className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-[13px] font-extrabold tracking-normal text-[var(--text-primary)]">
                      BOX LABELS
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--text-muted)] tabular-nums">
                      {boxConfig.paperSize} {boxConfig.orientation === 'landscape' ? 'Landscape' : 'Portrait'} · {boxGeometry.labelsPerPage}/page
                    </span>
                  </div>
                </div>
                <span className="text-base sm:text-lg font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                  {boxTotalLabels}
                </span>
              </button>
            </div>

            {/* Print & Formatting Toolbar (Price Label sections only) */}
            {activeSection !== 'box' && (
              <div className="relative z-20 mt-4 rounded-2xl liquid-glass-panel px-3.5 py-3.5 sm:px-4 sm:py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-2">
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-1.5 w-full xl:w-auto">
                <button
                  type="button"
                  onClick={() => openPrintPreview('all')}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 w-full sm:w-auto text-xs font-semibold rounded-xl liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Print Preview
                </button>

                <button
                  type="button"
                  onClick={() => triggerPrint('offer')}
                  aria-label={`Print Offer Labels (${offerSummary.totalPages} ${offerSummary.totalPages === 1 ? 'page' : 'pages'})`}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 w-full sm:w-auto text-xs font-semibold text-[var(--accent-offer-text)] bg-[var(--accent-offer-soft)] border border-[var(--accent-offer-border)] rounded-xl hover:bg-[#E1262F] hover:text-white active:scale-[0.985] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Print Offer ({offerSummary.totalPages}p)</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerPrint('rack')}
                  aria-label={`Print Rack Labels (${rackSummary.totalPages} ${rackSummary.totalPages === 1 ? 'page' : 'pages'})`}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 w-full sm:w-auto text-xs font-semibold rounded-xl liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Print Rack ({rackSummary.totalPages}p)</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerPrint('newArrival')}
                  aria-label={`Print New Arrival Labels (${newArrivalSummary.totalPages} ${newArrivalSummary.totalPages === 1 ? 'page' : 'pages'})`}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 w-full sm:w-auto text-xs font-semibold text-[#FACC15] bg-[#0B1F4D] border border-[#FACC15]/50 rounded-xl hover:bg-[#102A66] active:scale-[0.985] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Print New ({newArrivalSummary.totalPages}p)</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerPrint('discountRack')}
                  aria-label={`Print Discount Rack Labels (${discountRackSummary.totalPages} ${discountRackSummary.totalPages === 1 ? 'page' : 'pages'})`}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 w-full sm:w-auto text-xs font-extrabold text-[#0F172A] bg-[#FACC15] border border-[#D91A22]/70 rounded-xl hover:bg-[#FDE047] active:scale-[0.985] transition-transform whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0 text-[#D91A22]" aria-hidden="true" />
                  <span>Print Discount ({discountRackSummary.totalPages}p)</span>
                </button>

                {nonEmptyTypesCount >= 2 && (
                  <button
                    type="button"
                    onClick={() => triggerPrint('all')}
                    aria-label={`Print All Labels (${allSummary.totalPages} ${allSummary.totalPages === 1 ? 'page' : 'pages'})`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 w-full sm:w-auto text-xs font-semibold rounded-xl liquid-glass-cta whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  >
                    <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Print All ({allSummary.totalPages}p)</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-start xl:justify-end sm:gap-1.5 w-full xl:w-auto pt-2.5 border-t border-[var(--divider)] xl:pt-0 xl:border-t-0">
                <TemplatesMenu
                  templates={templates}
                  hasEntries={hasAnyEntries}
                  onSaveTemplate={handleSaveTemplate}
                  onLoadTemplate={handleLoadTemplate}
                  onDeleteTemplate={handleDeleteTemplate}
                />

                <label className="inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[42px] sm:min-h-0 sm:h-9 px-3 sm:px-1.5 rounded-xl liquid-glass-chip sm:border-transparent sm:bg-transparent sm:shadow-none text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={settings.showCurrencySymbol}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        showCurrencySymbol: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#E1262F] cursor-pointer"
                  />
                  Show MVR
                </label>

                <label className="inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[42px] sm:min-h-0 sm:h-9 px-3 sm:px-1.5 rounded-xl liquid-glass-chip sm:border-transparent sm:bg-transparent sm:shadow-none text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={settings.showCutGuides}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        showCutGuides: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#E1262F] cursor-pointer"
                  />
                  Cut Guides
                </label>

                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  disabled={!hasAnyEntries}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 sm:h-9 text-xs font-semibold text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)] rounded-xl hover:bg-[var(--danger-hover)] hover:text-[var(--danger-text-hover)] active:scale-[0.985] disabled:opacity-35 disabled:cursor-not-allowed transition-transform whitespace-nowrap shrink-0 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Clear All
                </button>
              </div>
            </div>
            )}

            {/* Validation Alert Banner */}
            <AnimatePresence>
              {printAlertMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  role="alert"
                  className="mt-4 rounded-2xl liquid-glass-alert px-4 py-3 flex items-center justify-between gap-3 text-sm text-[var(--danger-text)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{printAlertMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPrintAlertMessage(null)}
                    className="text-xs font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-0 px-1"
                  >
                    Dismiss
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Active Label Section Workspace */}
          <section className="relative z-10 mt-6 sm:mt-8 min-w-0" aria-label="Label entry workspace">
            <AnimatePresence mode="wait" initial={false}>
              {activeSection === 'offer' ? (
                <motion.div
                  key="offer-workspace"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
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
                </motion.div>
              ) : activeSection === 'rack' ? (
                <motion.div
                  key="rack-workspace"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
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
                </motion.div>
              ) : activeSection === 'newArrival' ? (
                <motion.div
                  key="new-arrival-workspace"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <NewArrivalEntryManager
                    newArrivals={newArrivals}
                    settings={settings}
                    showAllErrors={showAllErrors}
                    onAddNewArrival={handleAddNewArrival}
                    onDuplicateNewArrival={handleDuplicateNewArrival}
                    onUpdateNewArrival={handleUpdateNewArrival}
                    onRemoveNewArrival={handleRemoveNewArrival}
                    onOpenBulkPaste={() => setBulkPasteOpen(true)}
                  />
                </motion.div>
              ) : activeSection === 'discountRack' ? (
                <motion.div
                  key="discount-rack-workspace"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <DiscountRackEntryManager
                    discountRacks={discountRacks}
                    settings={settings}
                    showAllErrors={showAllErrors}
                    onAddDiscountRack={handleAddDiscountRack}
                    onDuplicateDiscountRack={handleDuplicateDiscountRack}
                    onUpdateDiscountRack={handleUpdateDiscountRack}
                    onRemoveDiscountRack={handleRemoveDiscountRack}
                    onChangeDiscountRackSize={handleChangeDiscountRackSize}
                    onOpenBulkPaste={() => setBulkPasteOpen(true)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="box-label-workspace"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <BoxLabelWorkspace
                    config={boxConfig}
                    onChangeConfig={setBoxConfig}
                    onResetConfig={() => setBoxConfig(createDefaultBoxLabelConfig())}
                    onPrintBoxLabels={handlePrintBoxLabels}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </main>

      {/* Interactive A4 Print Preview Modal */}
      <PrintPreviewModal
        open={previewOpen}
        offers={offers}
        racks={racks}
        newArrivals={newArrivals}
        discountRacks={discountRacks}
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
        description="This will remove all Offer Price Labels, Rack Price Labels, New Arrival Labels, and Discount Rack Labels from this workspace and clear saved browser data. This action cannot be undone."
        confirmLabel="Clear All Entries"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />

      {/* Bulk Paste Multi-Product Modal */}
      <BulkPasteModal
        open={bulkPasteOpen}
        mode={activeSection === 'box' ? 'offer' : activeSection}
        onAddOffers={handleBulkAddOffers}
        onAddRacks={handleBulkAddRacks}
        onAddNewArrivals={handleBulkAddNewArrivals}
        onAddDiscountRacks={handleBulkAddDiscountRacks}
        onClose={() => setBulkPasteOpen(false)}
      />

      {/* Exact Physical A4 Print Layout for Price Labels (visible only during price-label printing) */}
      <PrintSheetRenderer
        offers={offers}
        racks={racks}
        newArrivals={newArrivals}
        discountRacks={discountRacks}
        scope={printScope}
        settings={settings}
      />

      {/* Exact Physical Print Layout for Box Labels (visible only during box-label printing) */}
      <BoxLabelPrintRenderer
        active={printMode === 'box'}
        config={boxConfig}
        pages={boxPrintPages}
        geometry={boxGeometry}
      />
      </div>
    </MotionConfig>
  );
}
