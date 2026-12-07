import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronDown, FolderOpen, Save, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LabelTemplate } from '../types/labels';

interface TemplatesMenuProps {
  templates: LabelTemplate[];
  hasEntries: boolean;
  onSaveTemplate: (name: string) => { replaced: boolean; saved: LabelTemplate };
  onLoadTemplate: (template: LabelTemplate) => void;
  onDeleteTemplate: (id: string) => void;
}

export const TemplatesMenu: React.FC<TemplatesMenuProps> = ({
  templates,
  hasEntries,
  onSaveTemplate,
  onLoadTemplate,
  onDeleteTemplate,
}) => {
  const [open, setOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setConfirmDeleteId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setConfirmDeleteId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const trimmedName = templateName.trim();
  const isUpdatingExisting =
    trimmedName.length > 0 &&
    templates.some(
      (t) => t.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedName || !hasEntries) return;
    const result = onSaveTemplate(trimmedName);
    setTemplateName('');
    setConfirmDeleteId(null);
    setFeedback(
      result.replaced
        ? `Updated "${result.saved.name}"`
        : `Saved "${result.saved.name}"`
    );
  };

  const [alignRight, setAlignRight] = useState(false);
  const [mobileTopPx, setMobileTopPx] = useState<number | null>(null);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setFeedback(null);
        setConfirmDeleteId(null);
        if (containerRef.current && typeof window !== 'undefined') {
          const rect = containerRef.current.getBoundingClientRect();
          const popoverWidth = Math.min(384, window.innerWidth - 24);
          setAlignRight(rect.left + popoverWidth > window.innerWidth - 16);
          setMobileTopPx(Math.min(window.innerHeight - 320, rect.bottom + 8));
        }
      }
      return next;
    });
  };

  return (
    <div ref={containerRef} className="relative w-full sm:w-auto">
      <button
        type="button"
        data-testid="templates-dropdown-button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={handleToggle}
        className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[42px] sm:min-h-0 sm:h-9 w-full sm:w-auto text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          open
            ? 'liquid-glass-cta shadow-sm'
            : 'liquid-glass-btn'
        }`}
      >
        <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Templates{templates.length > 0 ? ` (${templates.length})` : ''}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            data-testid="templates-dropdown-panel"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.1, ease: [0.16, 1, 0.3, 1] }}
            style={
              typeof window !== 'undefined' &&
              window.innerWidth < 640 &&
              mobileTopPx !== null
                ? { top: `${Math.max(12, mobileTopPx)}px` }
                : undefined
            }
            className={`fixed left-4 right-4 sm:absolute sm:top-full ${
              alignRight ? 'sm:right-0 sm:left-auto' : 'sm:left-0 sm:right-auto'
            } sm:mt-2 sm:w-96 rounded-2xl liquid-glass-popover z-50 overflow-hidden`}
          >
            {/* Save Current Form */}
            <form
              onSubmit={handleSave}
              className="p-4 bg-[var(--subtle-hover)] border-b border-[var(--divider)]"
            >
              <label
                htmlFor="template-name-input"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-2"
              >
                Save Current Labels as Template
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  id="template-name-input"
                  data-testid="template-name-input"
                  type="text"
                  value={templateName}
                  onChange={(e) => {
                    setTemplateName(e.target.value);
                    if (feedback) setFeedback(null);
                  }}
                  placeholder="Template name (e.g. Weekend Promo)"
                  className="flex-1 min-w-0 rounded-xl liquid-glass-input px-3 py-2 sm:py-1.5 text-base sm:text-sm"
                />
                <button
                  type="submit"
                  data-testid="save-template-button"
                  disabled={!trimmedName || !hasEntries}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-xl liquid-glass-cta disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  {isUpdatingExisting ? 'Update' : 'Save'}
                </button>
              </div>
              {!hasEntries && (
                <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                  Add at least one label to save a template.
                </p>
              )}
              {feedback && (
                <p className="mt-2 text-[11px] font-semibold text-[var(--success-text)]">
                  {feedback}
                </p>
              )}
            </form>

            {/* Saved Templates List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-[var(--divider-subtle)]">
              {templates.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-[var(--text-muted)] leading-relaxed">
                  No saved templates yet. Save your current labels above to reuse them for recurring campaigns.
                </div>
              ) : (
                templates.map((tpl) => {
                  const isConfirming = confirmDeleteId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      data-testid="saved-template-item"
                      className="px-4 py-3 hover:bg-[var(--subtle-hover)] transition-colors flex items-center justify-between gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onLoadTemplate(tpl);
                          setOpen(false);
                          setConfirmDeleteId(null);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer group"
                      >
                        <span className="block text-sm font-semibold text-[var(--text-primary)] truncate">
                          {tpl.name}
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                          {tpl.offers.length} {tpl.offers.length === 1 ? 'offer' : 'offers'} ·{' '}
                          {tpl.racks.length} {tpl.racks.length === 1 ? 'rack' : 'racks'}
                          {tpl.newArrivals?.length
                            ? ` · ${tpl.newArrivals.length} ${
                                tpl.newArrivals.length === 1 ? 'new arrival' : 'new arrivals'
                              }`
                            : ''}
                          {tpl.discountRacks?.length
                            ? ` · ${tpl.discountRacks.length} ${
                                tpl.discountRacks.length === 1 ? 'discount' : 'discounts'
                              }`
                            : ''}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteTemplate(tpl.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#E1262F] rounded-lg hover:bg-[#C81E26] transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg liquid-glass-btn cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onLoadTemplate(tpl);
                                setOpen(false);
                                setConfirmDeleteId(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg liquid-glass-btn cursor-pointer"
                            >
                              <FolderOpen className="h-3 w-3" aria-hidden="true" />
                              Load
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tpl.id)}
                              aria-label={`Delete template ${tpl.name}`}
                              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:bg-[var(--danger-bg)] rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
