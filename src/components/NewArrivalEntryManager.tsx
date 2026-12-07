import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LabelSettings, NewArrivalLabelEntry } from '../types/labels';
import { formatMvrPrice, parsePriceValue, validateNewArrivalEntry } from '../utils/formatting';
import {
  getNextNewArrivalTarget,
  isArrowKey,
  shouldNavigateHorizontally,
  type NewArrivalField,
} from '../utils/keyboardNav';
import { NewArrivalLabelCard } from './NewArrivalLabelCard';

interface NewArrivalEntryManagerProps {
  newArrivals: NewArrivalLabelEntry[];
  settings: LabelSettings;
  showAllErrors: boolean;
  onAddNewArrival: () => string;
  onDuplicateNewArrival: (id: string) => string | null;
  onUpdateNewArrival: (id: string, patch: Partial<NewArrivalLabelEntry>) => void;
  onRemoveNewArrival: (id: string) => void;
  onOpenBulkPaste: () => void;
}

export const NewArrivalEntryManager: React.FC<NewArrivalEntryManagerProps> = ({
  newArrivals,
  settings,
  showAllErrors,
  onAddNewArrival,
  onDuplicateNewArrival,
  onUpdateNewArrival,
  onRemoveNewArrival,
  onOpenBulkPaste,
}) => {
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});
  const [touchedSubmitIds, setTouchedSubmitIds] = useState<Record<string, boolean>>({});
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [pendingFocus, setPendingFocus] = useState<{
    id: string;
    field: NewArrivalField;
  } | null>(null);

  const itemRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const codeRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const priceRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const getFieldRef = (
    id: string,
    field: NewArrivalField
  ): HTMLInputElement | null => {
    switch (field) {
      case 'itemName':
        return itemRefs.current[id] ?? null;
      case 'productCode':
        return codeRefs.current[id] ?? null;
      case 'price':
        return priceRefs.current[id] ?? null;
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
  }, [pendingFocus, newArrivals, editingIds]);

  const handleAdd = () => {
    const newId = onAddNewArrival();
    setEditingIds((prev) => ({ ...prev, [newId]: true }));
    setPendingFocus({ id: newId, field: 'itemName' });
  };

  const handleDuplicate = (id: string) => {
    const newId = onDuplicateNewArrival(id);
    if (newId) {
      setEditingIds((prev) => ({ ...prev, [newId]: true }));
      setPendingFocus({ id: newId, field: 'itemName' });
    }
  };

  const handleStartEdit = (id: string) => {
    setEditingIds((prev) => ({ ...prev, [id]: true }));
    setPendingFocus({ id, field: 'itemName' });
  };

  const handleDoneEdit = (entry: NewArrivalLabelEntry) => {
    const errors = validateNewArrivalEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      return;
    }
    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
  };

  const handleFieldKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    entry: NewArrivalLabelEntry,
    index: number,
    field: NewArrivalField
  ) => {
    if (e.key === '-' && field === 'price') {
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

      const target = getNextNewArrivalTarget(index, newArrivals.length, field, e.key);
      if (!target) return;

      e.preventDefault();
      const targetEntry = newArrivals[target.index];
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
      priceRefs.current[entry.id]?.focus();
      return;
    }

    const errors = validateNewArrivalEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      priceRefs.current[entry.id]?.focus();
      return;
    }

    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
    const nextEntry = newArrivals[index + 1];
    if (nextEntry) {
      setEditingIds((prev) => ({ ...prev, [nextEntry.id]: true }));
      setPendingFocus({ id: nextEntry.id, field: 'itemName' });
    } else {
      handleAdd();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left Column: New Arrival Entry Forms / Cards */}
      <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--divider)]">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              New Arrival Label Entries
            </h2>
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
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 sm:h-10 text-sm font-semibold text-[#FACC15] bg-[#0B1F4D] border border-[#FACC15]/50 rounded-xl hover:bg-[#102A66] active:scale-[0.985] transition-transform whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              ADD NEW ARRIVAL
            </button>
          </div>
        </div>

        {newArrivals.length === 0 ? (
          <div className="rounded-2xl liquid-glass-panel border-dashed p-6 sm:p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F4D] border border-[#FACC15]/50 text-[#FACC15]">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
              No new arrival labels added yet
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
              Add your first New Arrival square label or paste a list of products to highlight new stock on shelves.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 sm:h-10 text-sm font-semibold text-[#FACC15] bg-[#0B1F4D] border border-[#FACC15]/50 rounded-xl hover:bg-[#102A66] active:scale-[0.985] transition-transform whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First New Arrival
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
          <div className="flex flex-col gap-3" data-testid="new-arrival-entry-list">
            <AnimatePresence initial={false}>
              {newArrivals.map((entry, index) => {
                const errors = validateNewArrivalEntry(entry);
                const hasErrors = Object.keys(errors).length > 0;
                const shouldShowErrors =
                  showAllErrors || Boolean(touchedSubmitIds[entry.id]);
                const showPriceError =
                  Boolean(errors.price) &&
                  (shouldShowErrors || entry.price.trim() !== '');
                const isEditing =
                  Boolean(editingIds[entry.id]) || (showAllErrors && hasErrors);

                return (
                  <motion.article
                    key={entry.id}
                    layout="position"
                    initial={{ opacity: 0, y: 10, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    data-testid={`new-arrival-entry-card-${index + 1}`}
                    className={`rounded-2xl liquid-glass-card transition-colors p-4 ${
                      showPriceError
                        ? 'border-red-400/60 ring-1 ring-red-400/25'
                        : 'hover:border-[var(--glass-border-hover)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2.5 min-w-0">
                        <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          New Arrival #{index + 1}
                        </span>
                        {!isEditing && (
                          <>
                            <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                              {parsePriceValue(entry.price) !== null
                                ? formatMvrPrice(
                                    entry.price,
                                    settings.showCurrencySymbol
                                  )
                                : settings.showCurrencySymbol
                                  ? 'MVR --.--'
                                  : '--.--'}
                            </span>
                            {(entry.itemName.trim() || entry.productCode.trim()) && (
                              <span className="text-sm text-[var(--text-muted)] truncate">
                                {[entry.itemName.trim(), entry.productCode.trim()]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            )}
                          </>
                        )}
                        {showPriceError && (
                          <span className="text-xs font-semibold text-[var(--danger-text)]">
                            Price required
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
                        {isEditing ? (
                          <button
                            type="button"
                            onClick={() => handleDoneEdit(entry)}
                            aria-label={`Done editing New Arrival ${index + 1}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold text-[var(--success-text)] bg-[var(--success-bg)] border border-[var(--success-border)] rounded-lg hover:bg-[var(--success-hover)] active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Done
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(entry.id)}
                            aria-label={`Edit New Arrival ${index + 1}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold rounded-lg liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(entry.id)}
                          aria-label={`Duplicate New Arrival ${index + 1}`}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold rounded-lg liquid-glass-btn whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveNewArrival(entry.id)}
                          aria-label={`Remove New Arrival ${index + 1}`}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 sm:h-8 text-xs font-semibold text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)] rounded-lg hover:bg-[var(--danger-hover)] hover:text-[var(--danger-text-hover)] active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="mt-4 pt-3.5 border-t border-[var(--divider-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <label
                            htmlFor={`arrival-item-${entry.id}`}
                            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                          >
                            Item Name
                          </label>
                          <input
                            ref={(el) => {
                              itemRefs.current[entry.id] = el;
                            }}
                            id={`arrival-item-${entry.id}`}
                            type="text"
                            value={entry.itemName}
                            onChange={(e) =>
                              onUpdateNewArrival(entry.id, { itemName: e.target.value })
                            }
                            onKeyDown={(e) =>
                              handleFieldKeyDown(e, entry, index, 'itemName')
                            }
                            placeholder="Optional item name"
                            className="w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`arrival-code-${entry.id}`}
                            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                          >
                            Product Code
                          </label>
                          <input
                            ref={(el) => {
                              codeRefs.current[entry.id] = el;
                            }}
                            id={`arrival-code-${entry.id}`}
                            type="text"
                            value={entry.productCode}
                            onChange={(e) =>
                              onUpdateNewArrival(entry.id, { productCode: e.target.value })
                            }
                            onKeyDown={(e) =>
                              handleFieldKeyDown(e, entry, index, 'productCode')
                            }
                            placeholder="Optional · not printed"
                            className="w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm font-code"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`arrival-price-${entry.id}`}
                            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                          >
                            Price ({settings.showCurrencySymbol ? 'MVR' : 'Amount'}) *
                          </label>
                          <input
                            ref={(el) => {
                              priceRefs.current[entry.id] = el;
                            }}
                            id={`arrival-price-${entry.id}`}
                            type="text"
                            inputMode="decimal"
                            value={entry.price}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) =>
                              onUpdateNewArrival(entry.id, { price: e.target.value })
                            }
                            onKeyDown={(e) =>
                              handleFieldKeyDown(e, entry, index, 'price')
                            }
                            placeholder="0.00"
                            aria-invalid={showPriceError}
                            className={`w-full min-h-[44px] sm:min-h-0 rounded-xl liquid-glass-input px-3.5 py-2 text-base sm:text-sm tabular-nums ${
                              showPriceError
                                ? '!border-red-400/70 !bg-[var(--danger-input-bg)]'
                                : ''
                            }`}
                          />
                          {showPriceError && (
                            <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
                              {errors.price}
                            </p>
                          )}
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

      {/* Right Column: Live New Arrival Label Preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-22 min-w-0">
        <div className="rounded-2xl liquid-glass-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-[var(--divider)]">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Live New Arrival Preview
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                2&quot; × 2&quot; · 15 labels per A4 sheet
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              {newArrivals.length > 0 && (
                <div
                  className="inline-flex items-center rounded-xl liquid-glass-segmented p-0.5"
                  role="group"
                  aria-label="Zoom new arrival label preview"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
                    }
                    disabled={previewZoom <= 0.75}
                    aria-label="Zoom out new arrival preview"
                    className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer transition-colors"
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
                      setPreviewZoom((z) => Math.min(1.5, Number((z + 0.25).toFixed(2))))
                    }
                    disabled={previewZoom >= 1.5}
                    aria-label="Zoom in new arrival preview"
                    className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer transition-colors"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
              <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                {newArrivals.length} {newArrivals.length === 1 ? 'label' : 'labels'}
              </span>
            </div>
          </div>

          {newArrivals.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              Add a New Arrival entry to see its live 2&quot; × 2&quot; label preview.
            </div>
          ) : (
            <div className="mt-4 max-h-[680px] overflow-auto rounded-xl liquid-glass-stage p-4">
              <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
                <AnimatePresence initial={false}>
                  {newArrivals.map((entry, idx) => (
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
                          width: `${2 * previewZoom}in`,
                          height: `${2 * previewZoom}in`,
                        }}
                        className="relative shrink-0 overflow-hidden rounded-xs shadow-[0_12px_28px_rgba(15,23,42,0.28)]"
                      >
                        <div
                          style={{
                            width: '2in',
                            height: '2in',
                            transform: `scale(${previewZoom})`,
                            transformOrigin: 'top left',
                          }}
                        >
                          <NewArrivalLabelCard
                            entry={entry}
                            showCurrencySymbol={settings.showCurrencySymbol}
                            showCutGuide={settings.showCutGuides}
                          />
                        </div>
                      </div>
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">
                        New Arrival #{idx + 1}
                        {entry.itemName.trim() ? ` · ${entry.itemName.trim()}` : ''}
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
