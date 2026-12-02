import React from 'react';
import type {
  LabelSettings,
  OfferLabelEntry,
  PrintScope,
  RackLabelEntry,
} from '../types/labels';
import { A4_SPEC, buildA4Pages } from '../utils/pagination';
import { OfferLabelCard } from './OfferLabelCard';
import { RackLabelCard } from './RackLabelCard';

interface PrintSheetRendererProps {
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  scope: PrintScope;
  settings: LabelSettings;
}

export const PrintSheetRenderer: React.FC<PrintSheetRendererProps> = ({
  offers,
  racks,
  scope,
  settings,
}) => {
  const pages = buildA4Pages(offers, racks, scope);

  return (
    <div className="print-only-root hidden" aria-hidden="true">
      {pages.map((page) => (
        <div key={page.pageNumber} className="a4-print-page">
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
      ))}
    </div>
  );
};
