import React, { useEffect, useRef, useState } from 'react';
import { Check, ClipboardPaste, Copy, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import type { LabelSettings, RackLabelEntry } from '../types/labels';
import { formatMvrPrice, validateRackEntry } from '../utils/formatting';
import { RackLabelCard } from './RackLabelCard';

interface RackEntryManagerProps {
  racks: RackLabelEntry[];
  settings: LabelSettings;
  showAllErrors: boolean;
  onAddRack: () => string;
  onDuplicateRack: (id: string) => string | null;
  onUpdateRack: (id: string, patch: Partial<RackLabelEntry>) => void;
  onRemoveRack: (id: string) => void;
  onOpenBulkPaste: () => void;
}

export const RackEntryManager: React.FC<RackEntryManagerProps> = ({
  racks,
  settings,
  showAllErrors,
  onAddRack,
  onDuplicateRack,
  onUpdateRack,
  onRemoveRack,
  onOpenBulkPaste,
}) => {
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});
  const [touchedSubmitIds, setTouchedSubmitIds] = useState<Record<string, boolean>>({});
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);

  const itemRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const codeRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const priceRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!pendingFocusId) return;
    const input = itemRefs.current[pendingFocusId];
    if (input) {
      input.focus();
      input.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setPendingFocusId(null);
    }
  }, [pendingFocusId, racks, editingIds]);

  const handleAdd = () => {
    const newId = onAddRack();
    setEditingIds((prev) => ({ ...prev, [newId]: true }));
    setPendingFocusId(newId);
  };

  const handleDuplicate = (id: string) => {
    const newId = onDuplicateRack(id);
    if (newId) {
      setEditingIds((prev) => ({ ...prev, [newId]: true }));
      setPendingFocusId(newId);
    }
  };

  const handleStartEdit = (id: string) => {
    setEditingIds((prev) => ({ ...prev, [id]: true }));
    setPendingFocusId(id);
  };

  const handleDoneEdit = (entry: RackLabelEntry) => {
    const errors = validateRackEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      return;
    }
    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
  };

  const handleFieldEnter = (
    e: React.KeyboardEvent<HTMLInputElement>,
    entry: RackLabelEntry,
    index: number,
    field: 'itemName' | 'productCode' | 'rackPrice'
  ) => {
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

    // Rack Price Enter: validate, then move to next entry or add new rack entry
    const errors = validateRackEntry(entry);
    if (Object.keys(errors).length > 0) {
      setTouchedSubmitIds((prev) => ({ ...prev, [entry.id]: true }));
      return;
    }

    setEditingIds((prev) => ({ ...prev, [entry.id]: false }));
    const nextEntry = racks[index + 1];
    if (nextEntry) {
      setEditingIds((prev) => ({ ...prev, [nextEntry.id]: true }));
      setPendingFocusId(nextEntry.id);
    } else {
      handleAdd();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Rack Entry Forms / Cards */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Rack Label Entries
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              1.5&quot; × 1&quot; black &amp; white labels with large bold text. Press Enter in Price to add another.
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
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              ADD ANOTHER RACK LABEL
            </button>
          </div>
        </div>

        {racks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
              <Layers className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              No rack labels added yet
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 max-w-sm mx-auto">
              Add your first rack label or paste a list of prices to set individual shelf selling prices.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Rack Label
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
          <div className="flex flex-col gap-3" data-testid="rack-entry-list">
            {racks.map((entry, index) => {
              const errors = validateRackEntry(entry);
              const hasErrors = Object.keys(errors).length > 0;
              const shouldShowErrors =
                showAllErrors || Boolean(touchedSubmitIds[entry.id]);
              const isEditing =
                Boolean(editingIds[entry.id]) || (showAllErrors && hasErrors);

              return (
                <article
                  key={entry.id}
                  data-testid={`rack-entry-card-${index + 1}`}
                  className={`rounded-xl bg-white border transition-colors p-4 ${
                    shouldShowErrors && hasErrors
                      ? 'border-red-400 ring-1 ring-red-200'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        Rack #{index + 1}
                      </span>
                      {!isEditing && (
                        <>
                          <span className="text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatMvrPrice(
                              entry.rackPrice,
                              settings.showCurrencySymbol
                            )}
                          </span>
                          {(entry.itemName.trim() || entry.productCode.trim()) && (
                            <span className="text-sm text-slate-500 truncate">
                              {[entry.itemName.trim(), entry.productCode.trim()]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </>
                      )}
                      {shouldShowErrors && hasErrors && (
                        <span className="text-xs font-semibold text-red-600">
                          Price required
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isEditing ? (
                        <button
                          type="button"
                          onClick={() => handleDoneEdit(entry)}
                          aria-label={`Done editing Rack ${index + 1}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Done
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEdit(entry.id)}
                          aria-label={`Edit Rack ${index + 1}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDuplicate(entry.id)}
                        aria-label={`Duplicate Rack ${index + 1}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveRack(entry.id)}
                        aria-label={`Remove Rack ${index + 1}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-slate-200 rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label
                          htmlFor={`rack-item-${entry.id}`}
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Item Name <span className="text-slate-400">(Optional)</span>
                        </label>
                        <input
                          ref={(el) => {
                            itemRefs.current[entry.id] = el;
                          }}
                          id={`rack-item-${entry.id}`}
                          type="text"
                          value={entry.itemName}
                          onChange={(e) =>
                            onUpdateRack(entry.id, { itemName: e.target.value })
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
                          htmlFor={`rack-code-${entry.id}`}
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Product Code <span className="text-slate-400">(Optional)</span>
                        </label>
                        <input
                          ref={(el) => {
                            codeRefs.current[entry.id] = el;
                          }}
                          id={`rack-code-${entry.id}`}
                          type="text"
                          value={entry.productCode}
                          onChange={(e) =>
                            onUpdateRack(entry.id, { productCode: e.target.value })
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
                          htmlFor={`rack-price-${entry.id}`}
                          className="block text-xs font-semibold text-slate-800 mb-1"
                        >
                          Rack Price ({settings.showCurrencySymbol ? 'MVR' : 'Amount'}) *
                        </label>
                        <input
                          ref={(el) => {
                            priceRefs.current[entry.id] = el;
                          }}
                          id={`rack-price-${entry.id}`}
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0.01"
                          value={entry.rackPrice}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            onUpdateRack(entry.id, { rackPrice: e.target.value })
                          }
                          onKeyDown={(e) =>
                            handleFieldEnter(e, entry, index, 'rackPrice')
                          }
                          placeholder="0.00"
                          aria-invalid={Boolean(shouldShowErrors && errors.rackPrice)}
                          className={`w-full rounded-lg border px-3 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                            shouldShowErrors && errors.rackPrice
                              ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-500/15'
                              : 'border-slate-300 bg-white focus:border-slate-900 focus:ring-slate-900/10'
                          }`}
                        />
                        {shouldShowErrors && errors.rackPrice && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {errors.rackPrice}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Live Rack Label Preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Live Rack Label Preview
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Actual proportion: 1.5&quot; × 1&quot; · 40 labels per A4 sheet
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-700 tabular-nums">
              {racks.length} {racks.length === 1 ? 'label' : 'labels'}
            </span>
          </div>

          {racks.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Add a rack entry to see its live 1.5&quot; × 1&quot; label preview.
            </div>
          ) : (
            <div className="mt-4 max-h-[680px] overflow-y-auto pr-1">
              <div className="flex flex-wrap gap-3">
                {racks.map((entry, idx) => (
                  <div key={entry.id} className="flex flex-col items-center gap-1">
                    <RackLabelCard
                      entry={entry}
                      showCurrencySymbol={settings.showCurrencySymbol}
                      showCutGuide={settings.showCutGuides}
                    />
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      #{idx + 1}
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
