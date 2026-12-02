import React, { useEffect, useRef, useState } from 'react';
import { Check, ClipboardPaste, Copy, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import type { LabelSettings, OfferLabelEntry } from '../types/labels';
import {
  formatExpiryDate,
  formatMvrPrice,
  validateOfferEntry,
} from '../utils/formatting';
import { OfferLabelCard } from './OfferLabelCard';

interface OfferEntryManagerProps {
  offers: OfferLabelEntry[];
  settings: LabelSettings;
  showAllErrors: boolean;
  onAddOffer: () => string;
  onDuplicateOffer: (id: string) => string | null;
  onUpdateOffer: (id: string, patch: Partial<OfferLabelEntry>) => void;
  onRemoveOffer: (id: string) => void;
  onOpenBulkPaste: () => void;
}

export const OfferEntryManager: React.FC<OfferEntryManagerProps> = ({
  offers,
  settings,
  showAllErrors,
  onAddOffer,
  onDuplicateOffer,
  onUpdateOffer,
  onRemoveOffer,
  onOpenBulkPaste,
}) => {
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});
  const [touchedSubmitIds, setTouchedSubmitIds] = useState<Record<string, boolean>>({});
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);

  const itemRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const codeRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const wasRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const nowRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const expiryRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!pendingFocusId) return;
    const input = itemRefs.current[pendingFocusId];
    if (input) {
      input.focus();
      input.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setPendingFocusId(null);
    }
  }, [pendingFocusId, offers, editingIds]);

  const handleAdd = () => {
    const newId = onAddOffer();
    setEditingIds((prev) => ({ ...prev, [newId]: true }));
    setPendingFocusId(newId);
  };

  const handleDuplicate = (id: string) => {
    const newId = onDuplicateOffer(id);
    if (newId) {
      setEditingIds((prev) => ({ ...prev, [newId]: true }));
      setPendingFocusId(newId);
    }
  };

  const handleStartEdit = (id: string) => {
    setEditingIds((prev) => ({ ...prev, [id]: true }));
    setPendingFocusId(id);
  };

  const handleDoneEdit = (entry: OfferLabelEntry) => {
    const errors = validateOfferEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      return;
    }
    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
  };

  const handleFieldEnter = (
    e: React.KeyboardEvent<HTMLInputElement>,
    entry: OfferLabelEntry,
    index: number,
    field: 'itemName' | 'productCode' | 'wasPrice' | 'nowPrice' | 'expiryDate'
  ) => {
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
      nowRefs.current[entry.id]?.focus();
      return;
    }
    if (field === 'nowPrice') {
      expiryRefs.current[entry.id]?.focus();
      return;
    }

    // Expiry Date Enter: validate current entry, then jump to next editing entry or add a new one
    const errors = validateOfferEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      if (errors.wasPrice) {
        wasRefs.current[entry.id]?.focus();
      } else if (errors.nowPrice) {
        nowRefs.current[entry.id]?.focus();
      }
      return;
    }

    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
    const nextEntry = offers[index + 1];
    if (nextEntry) {
      setEditingIds((prev) => ({ ...prev, [nextEntry.id]: true }));
      setPendingFocusId(nextEntry.id);
    } else {
      handleAdd();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Offer Entry Forms / Cards */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Offer Label Entries
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              2&quot; × 3&quot; red labels. Optional item name appears on the label; product code is for reference only.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenBulkPaste}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
              Paste Multiple
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#D91A22] rounded-lg hover:bg-[#B8141B] transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              ADD ANOTHER OFFER
            </button>
          </div>
        </div>

        {offers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-[#D91A22]">
              <Tag className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              No offer labels added yet
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 max-w-sm mx-auto">
              Add your first promotional offer or paste a list of products to set individual WAS price, NOW price, and expiry date.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#D91A22] rounded-lg hover:bg-[#B8141B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Offer Label
              </button>
              <button
                type="button"
                onClick={onOpenBulkPaste}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                Paste Multiple
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5" data-testid="offer-entry-list">
            {offers.map((entry, index) => {
              const errors = validateOfferEntry(entry);
              const hasErrors = Object.keys(errors).length > 0;
              const shouldShowErrors =
                showAllErrors || Boolean(touchedSubmitIds[entry.id]);
              const isEditing =
                Boolean(editingIds[entry.id]) || (showAllErrors && hasErrors);

              return (
                <article
                  key={entry.id}
                  data-testid={`offer-entry-card-${index + 1}`}
                  className={`rounded-xl bg-white border transition-colors p-5 ${
                    shouldShowErrors && hasErrors
                      ? 'border-red-400 ring-1 ring-red-200'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        Offer #{index + 1}
                      </span>
                      {!isEditing && (entry.itemName.trim() || entry.productCode.trim()) && (
                        <span className="text-sm text-slate-600 truncate">
                          {[entry.itemName.trim(), entry.productCode.trim()]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                      {shouldShowErrors && hasErrors && (
                        <span className="text-xs font-semibold text-red-600">
                          Required fields incomplete
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isEditing ? (
                        <button
                          type="button"
                          onClick={() => handleDoneEdit(entry)}
                          aria-label={`Done editing Offer ${index + 1}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Done
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEdit(entry.id)}
                          aria-label={`Edit Offer ${index + 1}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDuplicate(entry.id)}
                        aria-label={`Duplicate Offer ${index + 1}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveOffer(entry.id)}
                        aria-label={`Remove Offer ${index + 1}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-slate-200 rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>

                  {/* Card Body */}
                  {isEditing ? (
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor={`offer-item-${entry.id}`}
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Item Name <span className="text-slate-400">(Optional)</span>
                        </label>
                        <input
                          ref={(el) => {
                            itemRefs.current[entry.id] = el;
                          }}
                          id={`offer-item-${entry.id}`}
                          type="text"
                          value={entry.itemName}
                          onChange={(e) =>
                            onUpdateOffer(entry.id, { itemName: e.target.value })
                          }
                          onKeyDown={(e) =>
                            handleFieldEnter(e, entry, index, 'itemName')
                          }
                          placeholder="Enter item name"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`offer-code-${entry.id}`}
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Product Code <span className="text-slate-400">(Optional)</span>
                        </label>
                        <input
                          ref={(el) => {
                            codeRefs.current[entry.id] = el;
                          }}
                          id={`offer-code-${entry.id}`}
                          type="text"
                          value={entry.productCode}
                          onChange={(e) =>
                            onUpdateOffer(entry.id, { productCode: e.target.value })
                          }
                          onKeyDown={(e) =>
                            handleFieldEnter(e, entry, index, 'productCode')
                          }
                          placeholder="Enter product code"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-code text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`offer-was-${entry.id}`}
                          className="block text-xs font-semibold text-slate-800 mb-1"
                        >
                          WAS Price ({settings.showCurrencySymbol ? 'MVR' : 'Amount'}) *
                        </label>
                        <input
                          ref={(el) => {
                            wasRefs.current[entry.id] = el;
                          }}
                          id={`offer-was-${entry.id}`}
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0.01"
                          value={entry.wasPrice}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            onUpdateOffer(entry.id, { wasPrice: e.target.value })
                          }
                          onKeyDown={(e) =>
                            handleFieldEnter(e, entry, index, 'wasPrice')
                          }
                          placeholder="0.00"
                          aria-invalid={Boolean(shouldShowErrors && errors.wasPrice)}
                          className={`w-full rounded-lg border px-3 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                            shouldShowErrors && errors.wasPrice
                              ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/15'
                              : 'border-slate-300 bg-white focus:border-slate-900 focus:ring-slate-900/10'
                          }`}
                        />
                        {shouldShowErrors && errors.wasPrice && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {errors.wasPrice}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`offer-now-${entry.id}`}
                          className="block text-xs font-semibold text-slate-800 mb-1"
                        >
                          NOW Price ({settings.showCurrencySymbol ? 'MVR' : 'Amount'}) *
                        </label>
                        <input
                          ref={(el) => {
                            nowRefs.current[entry.id] = el;
                          }}
                          id={`offer-now-${entry.id}`}
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0.01"
                          value={entry.nowPrice}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            onUpdateOffer(entry.id, { nowPrice: e.target.value })
                          }
                          onKeyDown={(e) =>
                            handleFieldEnter(e, entry, index, 'nowPrice')
                          }
                          placeholder="0.00"
                          aria-invalid={Boolean(shouldShowErrors && errors.nowPrice)}
                          className={`w-full rounded-lg border px-3 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                            shouldShowErrors && errors.nowPrice
                              ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/15'
                              : 'border-slate-300 bg-white focus:border-slate-900 focus:ring-slate-900/10'
                          }`}
                        />
                        {shouldShowErrors && errors.nowPrice && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {errors.nowPrice}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <label
                            htmlFor={`offer-expiry-${entry.id}`}
                            className="block text-xs font-semibold text-slate-800 mb-1"
                          >
                            Offer Expiry Date *
                          </label>
                          <input
                            ref={(el) => {
                              expiryRefs.current[entry.id] = el;
                            }}
                            id={`offer-expiry-${entry.id}`}
                            type="date"
                            value={entry.expiryDate}
                            onChange={(e) =>
                              onUpdateOffer(entry.id, { expiryDate: e.target.value })
                            }
                            onKeyDown={(e) =>
                              handleFieldEnter(e, entry, index, 'expiryDate')
                            }
                            aria-invalid={Boolean(shouldShowErrors && errors.expiryDate)}
                            className={`w-full sm:w-64 rounded-lg border px-3 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                              shouldShowErrors && errors.expiryDate
                                ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/15'
                                : 'border-slate-300 bg-white focus:border-slate-900 focus:ring-slate-900/10'
                            }`}
                          />
                          {shouldShowErrors && errors.expiryDate && (
                            <p className="mt-1 text-xs font-medium text-red-600">
                              {errors.expiryDate}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-slate-400">
                          Press Enter on Expiry Date to add next offer
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3.5 grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="block text-xs text-slate-500">WAS Price</span>
                        <span className="mt-0.5 block font-semibold text-slate-700 line-through tabular-nums">
                          {formatMvrPrice(entry.wasPrice, settings.showCurrencySymbol)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">NOW Price</span>
                        <span className="mt-0.5 block font-bold text-[#D91A22] tabular-nums">
                          {formatMvrPrice(entry.nowPrice, settings.showCurrencySymbol)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">Expiry Date</span>
                        <span className="mt-0.5 block font-medium text-slate-900 tabular-nums">
                          {formatExpiryDate(entry.expiryDate)}
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Live Offer Label Preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Live Offer Label Preview
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Actual proportion: 2&quot; × 3&quot; · 9 labels per A4 sheet
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-700 tabular-nums">
              {offers.length} {offers.length === 1 ? 'label' : 'labels'}
            </span>
          </div>

          {offers.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Add an offer entry to see its live 2&quot; × 3&quot; label preview.
            </div>
          ) : (
            <div className="mt-4 max-h-[680px] overflow-y-auto pr-1">
              <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
                {offers.map((entry, idx) => (
                  <div key={entry.id} className="flex flex-col items-center gap-1.5">
                    <OfferLabelCard
                      entry={entry}
                      showCurrencySymbol={settings.showCurrencySymbol}
                      showReference={settings.showReferenceOnOfferLabel}
                    />
                    <span className="text-xs text-slate-500 tabular-nums">
                      Offer #{idx + 1}
                      {entry.itemName.trim() ? ` · ${entry.itemName.trim()}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
