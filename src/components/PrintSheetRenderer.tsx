import React from 'react';
import type {
  DiscountRackLabelEntry,
  LabelSettings,
  NewArrivalLabelEntry,
  OfferLabelEntry,
  PrintScope,
  RackLabelEntry,
} from '../types/labels';
import { A4_SPEC, buildA4Pages, getDiscountRackA4Spec } from '../utils/pagination';
import { DiscountRackLabelCard } from './DiscountRackLabelCard';
import { NewArrivalLabelCard } from './NewArrivalLabelCard';
import { OfferLabelCard } from './OfferLabelCard';
import { RackLabelCard } from './RackLabelCard';

interface PrintSheetRendererProps {
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  newArrivals: NewArrivalLabelEntry[];
  discountRacks: DiscountRackLabelEntry[];
  scope: PrintScope;
  settings: LabelSettings;
}

export const PrintSheetRenderer: React.FC<PrintSheetRendererProps> = ({
  offers,
  racks,
  newArrivals,
  discountRacks,
  scope,
  settings,
}) => {
  const discountSize = settings.discountRackSize === '3x2' ? '3x2' : '2x3';
  const discountSpec = getDiscountRackA4Spec(discountSize);
  const pages = buildA4Pages(
    offers,
    racks,
    scope,
    newArrivals,
    discountRacks,
    discountSize
  );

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
          ) : page.type === 'rack' ? (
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
          ) : page.type === 'newArrival' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${A4_SPEC.newArrival.columns}, ${A4_SPEC.newArrival.widthIn}in)`,
                gap: `${A4_SPEC.newArrival.gapMm}mm`,
                justifyContent: 'start',
                alignContent: 'start',
              }}
            >
              {(page.items as NewArrivalLabelEntry[]).map((entry) => (
                <NewArrivalLabelCard
                  key={entry.id}
                  entry={entry}
                  showCurrencySymbol={settings.showCurrencySymbol}
                  showCutGuide={settings.showCutGuides}
                  forPrint
                />
              ))}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${discountSpec.columns}, ${discountSpec.widthIn}in)`,
                gap: `${discountSpec.gapMm}mm`,
                justifyContent: 'start',
                alignContent: 'start',
              }}
            >
              {(page.items as DiscountRackLabelEntry[]).map((entry) => (
                <DiscountRackLabelCard
                  key={entry.id}
                  entry={entry}
                  showCurrencySymbol={settings.showCurrencySymbol}
                  size={discountSize}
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
