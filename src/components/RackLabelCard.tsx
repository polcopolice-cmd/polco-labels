import React from 'react';
import type { RackLabelEntry } from '../types/labels';
import {
  formatMvrPrice,
  getRackLabelTypography,
  parsePriceValue,
} from '../utils/formatting';

interface RackLabelCardProps {
  entry: RackLabelEntry;
  showCurrencySymbol: boolean;
  showCutGuide?: boolean;
  forPrint?: boolean;
}

export const RackLabelCard: React.FC<RackLabelCardProps> = ({
  entry,
  showCurrencySymbol,
  showCutGuide = true,
  forPrint = false,
}) => {
  const hasPrice = parsePriceValue(entry.rackPrice) !== null;
  const formattedPrice = hasPrice
    ? formatMvrPrice(entry.rackPrice, showCurrencySymbol)
    : showCurrencySymbol
      ? 'MVR --.--'
      : '--.--';

  const trimmedName = entry.itemName.trim();
  const { hasItemName, itemNameClass, priceClass } = getRackLabelTypography(
    trimmedName,
    formattedPrice
  );

  return (
    <div
      data-testid="rack-label-card"
      style={{
        width: '1in',
        height: '0.5in',
        backgroundColor: '#FFFFFF',
        color: '#0038A8',
        boxSizing: 'border-box',
      }}
      className={`flex flex-col items-center justify-center px-[0.04in] py-[0.02in] overflow-hidden select-none ${
        hasItemName ? 'gap-[1.5px]' : ''
      } ${
        showCutGuide
          ? 'border border-dashed border-slate-300'
          : forPrint
            ? 'border border-slate-200/70'
            : 'border border-slate-200 shadow-xs'
      }`}
    >
      {hasItemName && (
        <span
          className={`w-full font-label-sans font-semibold text-center break-words line-clamp-2 overflow-hidden ${itemNameClass}`}
          style={{ color: '#0038A8' }}
        >
          {trimmedName}
        </span>
      )}
      <span
        className={`font-label-sans font-extrabold tabular-nums tracking-normal whitespace-nowrap text-center leading-none ${priceClass}`}
        style={{ color: '#0038A8' }}
      >
        {formattedPrice}
      </span>
    </div>
  );
};
