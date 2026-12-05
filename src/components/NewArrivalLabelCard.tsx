import React from 'react';
import type { NewArrivalLabelEntry } from '../types/labels';
import {
  formatMvrPrice,
  getNewArrivalTypography,
  parsePriceValue,
} from '../utils/formatting';

interface NewArrivalLabelCardProps {
  entry: NewArrivalLabelEntry;
  showCurrencySymbol: boolean;
  showCutGuide?: boolean;
  forPrint?: boolean;
}

export const NewArrivalLabelCard: React.FC<NewArrivalLabelCardProps> = ({
  entry,
  showCurrencySymbol,
  showCutGuide = false,
  forPrint = false,
}) => {
  const hasPrice = parsePriceValue(entry.price) !== null;
  const formattedPrice = hasPrice
    ? formatMvrPrice(entry.price, showCurrencySymbol)
    : showCurrencySymbol
      ? 'MVR --.--'
      : '--.--';

  const trimmedName = entry.itemName.trim();
  const { hasItemName, itemNameClass, priceClass } = getNewArrivalTypography(
    trimmedName,
    formattedPrice
  );

  return (
    <div
      data-testid="new-arrival-label-card"
      style={{
        width: '2in',
        height: '2in',
        backgroundColor: '#0B1F4D',
        boxSizing: 'border-box',
      }}
      className={`relative flex flex-col overflow-hidden select-none text-white ${
        forPrint
          ? showCutGuide
            ? 'outline outline-1 outline-slate-300'
            : ''
          : 'shadow-sm ring-1 ring-black/15'
      }`}
    >
      {/* Top & bottom yellow accent stripes */}
      <div
        aria-hidden="true"
        className="w-full h-[0.055in] shrink-0"
        style={{ backgroundColor: '#FACC15' }}
      />

      {/* Inner Navy Card Frame with subtle yellow inset hairline */}
      <div
        className="flex-1 flex flex-col items-center justify-between m-[0.075in] px-[0.085in] py-[0.09in] rounded-[3px]"
        style={{
          border: '1.25px solid rgba(250, 204, 21, 0.72)',
          background:
            'linear-gradient(180deg, rgba(16, 40, 96, 0.45) 0%, rgba(11, 31, 77, 0.92) 55%, rgba(7, 21, 56, 0.98) 100%)',
          boxSizing: 'border-box',
        }}
      >
        {/* Top Section: Prominent NEW ARRIVAL Heading */}
        <div className="w-full flex flex-col items-center text-center pt-[0.01in]">
          <div className="flex items-center justify-center gap-[0.05in] w-full">
            <span
              aria-hidden="true"
              className="inline-block h-[2px] flex-1 rounded-full"
              style={{ backgroundColor: '#FACC15' }}
            />
            <span
              className="font-label-sans font-extrabold uppercase tracking-[0.07em] leading-none whitespace-nowrap text-[12.5pt]"
              style={{ color: '#FACC15' }}
            >
              NEW ARRIVAL
            </span>
            <span
              aria-hidden="true"
              className="inline-block h-[2px] flex-1 rounded-full"
              style={{ backgroundColor: '#FACC15' }}
            />
          </div>
        </div>

        {/* Middle Section: Optional Item Name */}
        {hasItemName ? (
          <div className="w-full flex items-center justify-center flex-1 py-[0.03in]">
            <p
              data-testid="new-arrival-label-item-name"
              className={`w-full font-label-sans font-bold text-center text-white break-words line-clamp-2 overflow-hidden ${itemNameClass}`}
              style={{ color: '#FFFFFF' }}
            >
              {trimmedName}
            </p>
          </div>
        ) : (
          <div className="flex-1" aria-hidden="true" />
        )}

        {/* Bottom Hero Price Box with Yellow Accents */}
        <div
          className="w-full rounded-[4px] px-[0.07in] py-[0.09in] flex flex-col items-center justify-center text-center"
          style={{
            backgroundColor: '#071538',
            border: '2px solid #FACC15',
            boxShadow: 'inset 0 0 0 1px rgba(250, 204, 21, 0.18)',
            minHeight: hasItemName ? '0.62in' : '0.78in',
          }}
        >
          <span
            className={`font-label-sans font-extrabold text-white tabular-nums whitespace-nowrap tracking-normal leading-none ${priceClass}`}
            style={{ color: '#FFFFFF' }}
          >
            {formattedPrice}
          </span>
        </div>
      </div>

      {/* Bottom yellow accent bar */}
      <div
        aria-hidden="true"
        className="w-full h-[0.045in] shrink-0"
        style={{ backgroundColor: '#FACC15' }}
      />
    </div>
  );
};
