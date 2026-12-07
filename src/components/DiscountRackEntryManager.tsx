import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Check,
  ClipboardPaste,
  Copy,
  Percent,
  Pencil,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  DiscountRackLabelEntry,
  DiscountRackSize,
  LabelSettings,
} from '../types/labels';
import {
  calculateDiscountedPrice,
  calculateImpliedDiscountPercent,
  formatMvrPrice,
  parseDiscountPercent,
  resolveDiscountPercentBadge,
  validateDiscountRackEntry,
} from '../utils/formatting';
import { getDiscountRackA4Spec } from '../utils/pagination';
import {
  getNextDiscountRackTarget,
  isArrowKey,
  shouldNavigateHorizontally,
  type DiscountRackField,
} from '../utils/keyboardNav';
import { DiscountRackLabelCard } from './DiscountRackLabelCard';

interface DiscountRackEntryManagerProps {
  discountRacks: DiscountRackLabelEntry[];
  settings: LabelSettings;
  showAllErrors: boolean;
  onAddDiscountRack: () => string;
  onDuplicateDiscountRack: (id: string) => string | null;
  onUpdateDiscountRack: (
    id: string,
    patch: Partial<DiscountRackLabelEntry>
  ) => void;
  onRemoveDiscountRack: (id: string) => void;
  onChangeDiscountRackSize: (size: DiscountRackSize) => void;
  onOpenBulkPaste: () => void;
}

export const DiscountRackEntryManager: React.FC<
  DiscountRackEntryManagerProps
> = ({
  discountRacks,
  settings,
  showAllErrors,
  onAddDiscountRack,
  onDuplicateDiscountRack,
  onUpdateDiscountRack,
  onRemoveDiscountRack,
  onChangeDiscountRackSize,
  onOpenBulkPaste,
}) => {
  const activeSize: DiscountRackSize =
    settings.discountRackSize === '3x2' ? '3x2' : '2x3';
  const sizeSpec = getDiscountRackA4Spec(activeSize);
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});
  const [touchedSubmitIds, setTouchedSubmitIds] = useState<
    Record<string, boolean>
  >({});
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [pendingFocus, setPendingFocus] = useState<{
    id: string;
    field: DiscountRackField;
  } | null>(null);

  const itemRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const codeRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const wasRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const discountRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const nowRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const getFieldRef = (
    id: string,
    field: DiscountRackField
  ): HTMLInputElement | null => {
    switch (field) {
      case 'itemName':
        return itemRefs.current[id] ?? null;
      case 'productCode':
        return codeRefs.current[id] ?? null;
      case 'wasPrice':
        return wasRefs.current[id] ?? null;
      case 'discountPercent':
        return discountRefs.current[id] ?? null;
      case 'nowPrice':
        return nowRefs.current[id] ?? null;
    }
  };

  useEffect(() => {
    if (!pendingFocus) return;
    const input = getFieldRef(pendingFocus.id, pendingFocus.field);
    if (input) {
      input.focus();
      input.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setPendingFocus(null);
    }
  }, [pendingFocus, discountRacks, editingIds]);

  const handleAdd = () => {
    const newId = onAddDiscountRack();
    setEditingIds((prev) => ({ ...prev, [newId]: true }));
    setPendingFocus({ id: newId, field: 'itemName' });
  };

  const handleDuplicate = (id: string) => {
    const newId = onDuplicateDiscountRack(id);
    if (newId) {
      setEditingIds((prev) => ({ ...prev, [newId]: true }));
      setPendingFocus({ id: newId, field: 'itemName' });
    }
  };

  const handleStartEdit = (id: string) => {
    setEditingIds((prev) => ({ ...prev, [id]: true }));
    setPendingFocus({ id, field: 'itemName' });
  };

  const handleDoneEdit = (entry: DiscountRackLabelEntry) => {
    const errors = validateDiscountRackEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      return;
    }
    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
  };

  const handleWasPriceChange = (
    entry: DiscountRackLabelEntry,
    nextWasRaw: string
  ) => {
    const sanitized = nextWasRaw.replace(/-/g, '');
    if (entry.autoCalculate) {
      const computed = calculateDiscountedPrice(
        sanitized,
        entry.discountPercent
      );
      onUpdateDiscountRack(entry.id, {
        wasPrice: sanitized,
        nowPrice: computed ?? '',
      });
    } else {
      const impliedPct =
        calculateImpliedDiscountPercent(sanitized, entry.nowPrice) ?? '';
      onUpdateDiscountRack(entry.id, {
        wasPrice: sanitized,
        discountPercent: impliedPct,
      });
    }
  };

  const handleDiscountPercentChange = (
    entry: DiscountRackLabelEntry,
    nextPctRaw: string
  ) => {
    if (!entry.autoCalculate) return;
    const sanitized = nextPctRaw.replace(/[-%]/g, '');
    const computed = calculateDiscountedPrice(entry.wasPrice, sanitized);
    onUpdateDiscountRack(entry.id, {
      discountPercent: sanitized,
      nowPrice: computed ?? '',
    });
  };

  const handleManualNowPriceChange = (
    entry: DiscountRackLabelEntry,
    nextNowRaw: string
  ) => {
    const sanitized = nextNowRaw.replace(/-/g, '');
    const impliedPct =
      calculateImpliedDiscountPercent(entry.wasPrice, sanitized) ?? '';
    onUpdateDiscountRack(entry.id, {
      nowPrice: sanitized,
      discountPercent: impliedPct,
    });
  };

  const handleSetPricingMode = (
    entry: DiscountRackLabelEntry,
    nextAuto: boolean
  ) => {
    if (nextAuto === entry.autoCalculate) return;
    if (nextAuto) {
      const nextPct =
        entry.discountPercent.trim() ||
        calculateImpliedDiscountPercent(entry.wasPrice, entry.nowPrice) ||
        '';
      const computed = calculateDiscountedPrice(entry.wasPrice, nextPct);
      onUpdateDiscountRack(entry.id, {
        autoCalculate: true,
        discountPercent: nextPct,
        nowPrice: computed ?? '',
      });
      setPendingFocus({ id: entry.id, field: 'discountPercent' });
    } else {
      const startingNow =
        entry.nowPrice.trim() ||
        calculateDiscountedPrice(entry.wasPrice, entry.discountPercent) ||
        '';
      const impliedPct =
        calculateImpliedDiscountPercent(entry.wasPrice, startingNow) ?? '';
      onUpdateDiscountRack(entry.id, {
        autoCalculate: false,
        nowPrice: startingNow,
        discountPercent: impliedPct,
      });
      setPendingFocus({ id: entry.id, field: 'nowPrice' });
    }
  };

  const handleFieldKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    entry: DiscountRackLabelEntry,
    index: number,
    field: DiscountRackField
  ) => {
    if (e.key === '-') {
      e.preventDefault();
      return;
    }

    if (isArrowKey(e.key)) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const direction = e.key === 'ArrowLeft' ? 'left' : 'right';
        if (!shouldNavigateHorizontally(e.currentTarget, direction)) {
          return;
        }
      }

      const target = getNextDiscountRackTarget(
        index,
        discountRacks.length,
        field,
        e.key,
        !entry.autoCalculate
      );
      if (!target) return;

      e.preventDefault();
      const targetEntry = discountRacks[target.index];
      if (!targetEntry) return;

      const directInput = getFieldRef(targetEntry.id, target.field);
      if (directInput && editingIds[targetEntry.id]) {
        directInput.focus();
        directInput.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        setEditingIds((prev) => ({ ...prev, [targetEntry.id]: true }));
        setPendingFocus({ id: targetEntry.id, field: target.field });
      }
      return;
    }

    if (e.key !== 'Enter') return;
    e.preventDefault();

    if (field === 'itemName') {
      codeRefs.current[entry.id]?.focus();
      return;
    }
    if (field === 'productCode') {
      wasRefs.current[entry.id]?.focus();
      return;
    }
    if (field === 'wasPrice') {
      if (entry.autoCalculate) {
        discountRefs.current[entry.id]?.focus();
      } else {
        nowRefs.current[entry.id]?.focus();
      }
      return;
    }
    if (field === 'discountPercent' && !entry.autoCalculate) {
      nowRefs.current[entry.id]?.focus();
      return;
    }

    const errors = validateDiscountRackEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      if (errors.wasPrice) wasRefs.current[entry.id]?.focus();
      else if (errors.discountPercent) discountRefs.current[entry.id]?.focus();
      else if (errors.nowPrice && !entry.autoCalculate) {
        nowRefs.current[entry.id]?.focus();
      }
      return;
    }

    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
    const nextEntry = discountRacks[index + 1];
    if (nextEntry) {
      setEditingIds((prev) => ({ ...prev, [nextEntry.id]: true }));
      setPendingFocus({ id: nextEntry.id, field: 'itemName' });
    } else {
      handleAdd();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left Column: Discount Rack Entry Forms / Cards */}
      <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--divider)]">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Discount Rack Label Entries
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">
              {sizeSpec.label} yellow &amp; red labels · Auto nearest MVR 5 or Manual price
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={onOpenBulkPaste}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 sm:h-10 text-sm font-semibold rounded-xl liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardPaste className="h-4 w-4 shrink-0" aria-hidden="true" />
              Paste Multiple
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 sm:h-10 text-sm font-extrabold text-[#0F172A] bg-[#FACC15] border border-[#D91A22]/70 rounded-xl hover:bg-[#FDE047] active:scale-[0.985] transition-transform whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0 text-[#D91A22]" aria-hidden="true" />
              ADD DISCOUNT RACK
            </button>
          </div>
        </div>

        {discountRacks.length === 0 ? (
          <div className="rounded-2xl liquid-glass-panel border-dashed p-6 sm:p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FACC15] border-2 border-[#D91A22] text-[#D91A22]">
              <Percent className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
              No discount rack labels added yet
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
              Add a {sizeSpec.label} yellow &amp; red discount rack label with automatic percentage calculation or manual final price entry.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 sm:h-10 text-sm font-extrabold text-[#0F172A] bg-[#FACC15] border border-[#D91A22]/70 rounded-xl hover:bg-[#FDE047] active:scale-[0.985] transition-transform whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Plus className="h-4 w-4 text-[#D91A22]" aria-hidden="true" />
                Add First Discount Rack
              </button>
              <button
                type="button"
                onClick={onOpenBulkPaste}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 sm:h-10 text-sm font-semibold rounded-xl liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                Paste Multiple
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3" data-testid="discount-rack-entry-list">
            <AnimatePresence initial={false}>
              {discountRacks.map((entry, index) => {
                const errors = validateDiscountRackEntry(entry);
                const hasErrors = Object.keys(errors).length > 0;
                const shouldShowErrors =
                  showAllErrors || Boolean(touchedSubmitIds[entry.id]);
                const isEditing =
                  Boolean(editingIds[entry.id]) || (showAllErrors && hasErrors);

                const effectiveNowRaw = entry.autoCalculate
                  ? (calculateDiscountedPrice(
                      entry.wasPrice,
                      entry.discountPercent
                    ) ?? '')
                  : entry.nowPrice;
                const impliedPercentStr = calculateImpliedDiscountPercent(
                  entry.wasPrice,
                  effectiveNowRaw
                );
                const displayDiscountPercent = entry.autoCalculate
                  ? entry.discountPercent
                  : (impliedPercentStr ?? '');
                const typedAutoPercent = entry.autoCalculate
                  ? parseDiscountPercent(entry.discountPercent)
                  : null;
                const percentBadge = resolveDiscountPercentBadge(
                  entry.discountPercent,
                  entry.wasPrice,
                  effectiveNowRaw
                );

                return (
                  <motion.article
                    key={entry.id}
                    layout="position"
                    initial={{ opacity: 0, y: 10, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    data-testid={`discount-rack-entry-card-${index + 1}`}
                    className={`rounded-2xl liquid-glass-card p-4 ${
                      shouldShowErrors && hasErrors
                        ? 'border-red-400/60 ring-1 ring-red-400/25'
                        : 'hover:border-[var(--glass-border-hover)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-baseline gap-2.5 min-w-0">
                        <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          Discount #{index + 1}
                        </span>
                        {!isEditing && (
                          <>
                            <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                              {effectiveNowRaw.trim()
                                ? formatMvrPrice(
                                    effectiveNowRaw,
                                    settings.showCurrencySymbol
                                  )
                                : settings.showCurrencySymbol
                                  ? 'MVR --.--'
                                  : '--.--'}
                            </span>
                            {percentBadge && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#D91A22] text-white tabular-nums">
                                {percentBadge}
                              </span>
                            )}
                            {(entry.itemName.trim() || entry.productCode.trim()) && (
                              <span className="text-sm text-[var(--text-muted)] truncate">
                                {[entry.itemName.trim(), entry.productCode.trim()]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            )}
                          </>
                        )}
                        {shouldShowErrors && hasErrors && (
                          <span className="text-xs font-semibold text-[var(--danger-text)]">
                            Check required price / discount
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
                        {isEditing ? (
                          <button
                            type="button"
                            onClick={() => handleDoneEdit(entry)}
                            aria-label={`Done editing Discount Rack ${index + 1}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold text-[var(--success-text)] bg-[var(--success-bg)] border border-[var(--success-border)] rounded-lg hover:bg-[var(--success-hover)] active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Done
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(entry.id)}
                            aria-label={`Edit Discount Rack ${index + 1}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold rounded-lg liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(entry.id)}
                          aria-label={`Duplicate Discount Rack ${index + 1}`}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold rounded-lg liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveDiscountRack(entry.id)}
                          aria-label={`Remove Discount Rack ${index + 1}`}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)] rounded-lg hover:bg-[var(--danger-hover)] hover:text-[var(--danger-text-hover)] active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="mt-4 pt-3.5 border-t border-[var(--divider-subtle)] flex flex-col gap-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label
                              htmlFor={`discount-item-${entry.id}`}
                              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                            >
                              Item Name{' '}
                              <span className="text-[var(--text-muted)]">
                                (Optional)
                              </span>
                            </label>
                            <input
                              ref={(el) => {
                                itemRefs.current[entry.id] = el;
                              }}
                              id={`discount-item-${entry.id}`}
                              type="text"
                              value={entry.itemName}
                              onChange={(e) =>
                                onUpdateDiscountRack(entry.id, {
                                  itemName: e.target.value,
                                })
                              }
                              onKeyDown={(e) =>
                                handleFieldKeyDown(e, entry, index, 'itemName')
                              }
                              placeholder="Enter item name"
                              className="w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`discount-code-${entry.id}`}
                              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                            >
                              Product Code{' '}
                              <span className="text-[var(--text-muted)]">
                                (Optional, not printed)
                              </span>
                            </label>
                            <input
                              ref={(el) => {
                                codeRefs.current[entry.id] = el;
                              }}
                              id={`discount-code-${entry.id}`}
                              type="text"
                              value={entry.productCode}
                              onChange={(e) =>
                                onUpdateDiscountRack(entry.id, {
                                  productCode: e.target.value,
                                })
                              }
                              onKeyDown={(e) =>
                                handleFieldKeyDown(
                                  e,
                                  entry,
                                  index,
                                  'productCode'
                                )
                              }
                              placeholder="Identification only"
                              className="w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm font-code"
                            />
                          </div>
                        </div>

                        {/* Per-Label Pricing Mode Bar (AUTO / MANUAL) */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl liquid-glass-stage px-3 py-2">
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              Price Mode
                            </span>
                            <span className="ml-2 text-xs text-[var(--text-muted)]">
                              {entry.autoCalculate
                                ? 'Auto rounds final price to nearest MVR 5'
                                : 'Direct manual price · % updates automatically'}
                            </span>
                          </div>
                          <div
                            role="group"
                            aria-label={`Price mode for Discount Rack ${index + 1}`}
                            data-testid={`auto-calc-toggle-${index + 1}`}
                            className="inline-flex items-center rounded-lg liquid-glass-segmented p-0.5 shrink-0"
                          >
                            <button
                              type="button"
                              aria-pressed={entry.autoCalculate}
                              data-testid={`discount-mode-auto-${index + 1}`}
                              onClick={() => handleSetPricingMode(entry, true)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold tracking-wide transition-all cursor-pointer ${
                                entry.autoCalculate
                                  ? 'bg-[#FACC15] text-[#0F172A] shadow-sm'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <Calculator className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              AUTO
                            </button>
                            <button
                              type="button"
                              aria-pressed={!entry.autoCalculate}
                              data-testid={`discount-mode-manual-${index + 1}`}
                              onClick={() => handleSetPricingMode(entry, false)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold tracking-wide transition-all cursor-pointer ${
                                !entry.autoCalculate
                                  ? 'bg-[#D91A22] text-white shadow-sm'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              MANUAL
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-start">
                          <div>
                            <label
                              htmlFor={`discount-was-${entry.id}`}
                              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                            >
                              Original / WAS Price (
                              {settings.showCurrencySymbol ? 'MVR' : 'Amount'}) *
                            </label>
                            <input
                              ref={(el) => {
                                wasRefs.current[entry.id] = el;
                              }}
                              id={`discount-was-${entry.id}`}
                              type="text"
                              inputMode="decimal"
                              value={entry.wasPrice}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) =>
                                handleWasPriceChange(entry, e.target.value)
                              }
                              onKeyDown={(e) =>
                                handleFieldKeyDown(e, entry, index, 'wasPrice')
                              }
                              placeholder="0.00"
                              aria-invalid={Boolean(
                                shouldShowErrors && errors.wasPrice
                              )}
                              className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                                shouldShowErrors && errors.wasPrice
                                  ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                                  : ''
                              }`}
                            />
                            {shouldShowErrors && errors.wasPrice && (
                              <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                                {errors.wasPrice}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor={`discount-pct-${entry.id}`}
                              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                            >
                              Discount %{' '}
                              <span className="text-[var(--text-muted)]">
                                {entry.autoCalculate
                                  ? '(Optional, 0–100)'
                                  : '(Auto from prices)'}
                              </span>
                            </label>
                            <input
                              ref={(el) => {
                                discountRefs.current[entry.id] = el;
                              }}
                              id={`discount-pct-${entry.id}`}
                              type="text"
                              inputMode="decimal"
                              readOnly={!entry.autoCalculate}
                              value={displayDiscountPercent}
                              onFocus={(e) => {
                                if (entry.autoCalculate) {
                                  e.currentTarget.select();
                                }
                              }}
                              onChange={(e) =>
                                handleDiscountPercentChange(entry, e.target.value)
                              }
                              onKeyDown={(e) =>
                                handleFieldKeyDown(
                                  e,
                                  entry,
                                  index,
                                  'discountPercent'
                                )
                              }
                              placeholder={
                                entry.autoCalculate ? 'e.g. 20' : 'Auto %'
                              }
                              aria-invalid={Boolean(
                                shouldShowErrors && errors.discountPercent
                              )}
                              className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                                !entry.autoCalculate
                                  ? 'opacity-80 cursor-default'
                                  : ''
                              } ${
                                shouldShowErrors && errors.discountPercent
                                  ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                                  : ''
                              }`}
                            />
                            {shouldShowErrors && errors.discountPercent && (
                              <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                                {errors.discountPercent}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor={`discount-now-${entry.id}`}
                              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                            >
                              Final / NOW Price *{' '}
                              <span className="text-[var(--text-muted)] font-normal">
                                {entry.autoCalculate ? '(Nearest 5)' : '(Manual)'}
                              </span>
                            </label>
                            <input
                              ref={(el) => {
                                nowRefs.current[entry.id] = el;
                              }}
                              id={`discount-now-${entry.id}`}
                              type="text"
                              inputMode="decimal"
                              readOnly={entry.autoCalculate}
                              value={effectiveNowRaw}
                              onFocus={(e) => {
                                if (!entry.autoCalculate) {
                                  e.currentTarget.select();
                                }
                              }}
                              onChange={(e) => {
                                if (!entry.autoCalculate) {
                                  handleManualNowPriceChange(
                                    entry,
                                    e.target.value
                                  );
                                }
                              }}
                              onKeyDown={(e) =>
                                handleFieldKeyDown(e, entry, index, 'nowPrice')
                              }
                              placeholder={
                                entry.autoCalculate ? 'Auto (0 / 5)' : '0.00'
                              }
                              aria-invalid={Boolean(
                                shouldShowErrors && errors.nowPrice
                              )}
                              className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                                entry.autoCalculate
                                  ? 'opacity-80 cursor-default'
                                  : ''
                              } ${
                                shouldShowErrors && errors.nowPrice
                                  ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                                  : ''
                              }`}
                            />
                            {shouldShowErrors && errors.nowPrice && (
                              <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                                {errors.nowPrice}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                          <span>
                            {entry.autoCalculate
                              ? typedAutoPercent !== null &&
                                impliedPercentStr !== null &&
                                Number(impliedPercentStr) !== typedAutoPercent
                                ? `Rounded to nearest MVR 5 · Label shows ${impliedPercentStr}% OFF to match final price`
                                : 'Auto Mode: Final = Original × (1 − % ÷ 100), rounded to nearest MVR 5'
                              : 'Manual Mode: Exact Final Price kept unchanged (no rounding)'}
                          </span>
                          <span className="hidden sm:inline">
                            Arrow keys move fields · Enter advances
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 pt-2.5 border-t border-[var(--divider-subtle)] grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <span className="block text-xs text-[var(--text-muted)]">
                            Original (WAS)
                          </span>
                          <span className="mt-0.5 block font-semibold text-[var(--text-secondary)] line-through tabular-nums">
                            {entry.wasPrice.trim()
                              ? formatMvrPrice(
                                  entry.wasPrice,
                                  settings.showCurrencySymbol
                                )
                              : '--.--'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-[var(--text-muted)]">
                            Discount %
                          </span>
                          <span className="mt-0.5 block font-semibold text-[var(--accent-offer-text)] tabular-nums">
                            {percentBadge ?? 'None'}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-[var(--text-muted)]">
                            Final (NOW){' '}
                            <span className="text-[10px]">
                              ({entry.autoCalculate ? 'Auto' : 'Manual'})
                            </span>
                          </span>
                          <span className="mt-0.5 block font-bold text-[var(--text-primary)] tabular-nums">
                            {effectiveNowRaw.trim()
                              ? formatMvrPrice(
                                  effectiveNowRaw,
                                  settings.showCurrencySymbol
                                )
                              : '--.--'}
                          </span>
                        </div>
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Right Column: Live Discount Rack Label Preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-22 min-w-0">
        <div className="rounded-2xl liquid-glass-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-[var(--divider)]">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Live Discount Rack Preview
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                {sizeSpec.label} · {sizeSpec.perPage} labels per A4 sheet
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                className="inline-flex items-center rounded-xl liquid-glass-segmented p-0.5"
                role="group"
                aria-label="Discount rack label size"
              >
                <button
                  type="button"
                  data-testid="discount-size-2x3"
                  aria-pressed={activeSize === '2x3'}
                  onClick={() => onChangeDiscountRackSize('2x3')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    activeSize === '2x3'
                      ? 'bg-[#FACC15] text-[#0F172A] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  W:2&quot; × H:3&quot;
                </button>
                <button
                  type="button"
                  data-testid="discount-size-3x2"
                  aria-pressed={activeSize === '3x2'}
                  onClick={() => onChangeDiscountRackSize('3x2')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    activeSize === '3x2'
                      ? 'bg-[#FACC15] text-[#0F172A] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  W:3&quot; × H:2&quot;
                </button>
              </div>
              {discountRacks.length > 0 && (
                <div
                  className="inline-flex items-center rounded-xl liquid-glass-segmented p-0.5"
                  role="group"
                  aria-label="Zoom discount rack label preview"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) =>
                        Math.max(0.75, Number((z - 0.25).toFixed(2)))
                      )
                    }
                    disabled={previewZoom <= 0.75}
                    aria-label="Zoom out discount rack preview"
                    className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(1)}
                    className="px-1.5 text-[11px] font-semibold text-[var(--text-primary)] tabular-nums cursor-pointer"
                    title="Reset preview zoom to 100%"
                  >
                    {Math.round(previewZoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) =>
                        Math.min(1.5, Number((z + 0.25).toFixed(2)))
                      )
                    }
                    disabled={previewZoom >= 1.5}
                    aria-label="Zoom in discount rack preview"
                    className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
              <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                {discountRacks.length}{' '}
                {discountRacks.length === 1 ? 'label' : 'labels'}
              </span>
            </div>
          </div>

          {discountRacks.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              Add a Discount Rack entry to see its live {sizeSpec.label} label preview.
            </div>
          ) : (
            <div className="mt-4 max-h-[680px] overflow-auto rounded-xl liquid-glass-stage p-4">
              <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
                <AnimatePresence initial={false}>
                  {discountRacks.map((entry, idx) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="flex flex-col items-center gap-1.5 max-w-full"
                    >
                      <div
                        style={{
                          width: `${sizeSpec.widthIn * previewZoom}in`,
                          height: `${sizeSpec.heightIn * previewZoom}in`,
                        }}
                        className="relative shrink-0 overflow-hidden rounded-xs shadow-[0_12px_28px_rgba(15,23,42,0.28)]"
                      >
                        <div
                          style={{
                            width: `${sizeSpec.widthIn}in`,
                            height: `${sizeSpec.heightIn}in`,
                            transform: `scale(${previewZoom})`,
                            transformOrigin: 'top left',
                          }}
                        >
                          <DiscountRackLabelCard
                            entry={entry}
                            showCurrencySymbol={settings.showCurrencySymbol}
                            size={activeSize}
                            showCutGuide={settings.showCutGuides}
                          />
                        </div>
                      </div>
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">
                        Discount #{idx + 1}
                        {entry.itemName.trim()
                          ? ` · ${entry.itemName.trim()}`
                          : ''}
                      </span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
