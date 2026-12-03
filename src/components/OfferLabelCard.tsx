import React from 'react';
import type { OfferLabelEntry } from '../types/labels';
import { formatExpiryDate, formatMvrPrice, parsePriceValue } from '../utils/formatting';

interface OfferLabelCardProps {
  entry: OfferLabelEntry;
  showCurrencySymbol: boolean;
  showReference?: boolean;
  forPrint?: boolean;
  showCutGuide?: boolean;
}

function getNowPriceSizeClass(formattedPrice: string): string {
  const len = formattedPrice.length;
  if (len <= 7) return 'text-[21pt] leading-none';
  if (len <= 10) return 'text-[17.5pt] leading-none';
  if (len <= 13) return 'text-[14pt] leading-tight';
  return 'text-[11.5pt] leading-tight';
}

function getWasPriceSizeClass(formattedPrice: string): string {
  const len = formattedPrice.length;
  if (len <= 10) return 'text-[11pt] leading-none';
  return 'text-[9.5pt] leading-none';
}

function getOfferItemNameSizeClass(name: string): string {
  const len = name.length;
  if (len <= 18) return 'text-[9.5pt] leading-[1.12]';
  if (len <= 30) return 'text-[8.5pt] leading-[1.1]';
  return 'text-[7.5pt] leading-[1.08]';
}

export const OfferLabelCard: React.FC<OfferLabelCardProps> = ({
  entry,
  showCurrencySymbol,
  forPrint = false,
  showCutGuide = false,
}) => {
  const hasWas = parsePriceValue(entry.wasPrice) !== null;
  const hasNow = parsePriceValue(entry.nowPrice) !== null;

  const formattedWas = hasWas
    ? formatMvrPrice(entry.wasPrice, showCurrencySymbol)
    : showCurrencySymbol
      ? 'MVR --.--'
      : '--.--';

  const formattedNow = hasNow
    ? formatMvrPrice(entry.nowPrice, showCurrencySymbol)
    : showCurrencySymbol
      ? 'MVR --.--'
      : '--.--';

  const trimmedExpiry = entry.expiryDate.trim();
  const formattedExpiry = trimmedExpiry ? formatExpiryDate(trimmedExpiry) : '';
  const trimmedName = entry.itemName.trim();

  return (
    <div
      data-testid="offer-label-card"
      style={{
        width: '2in',
        height: '3in',
        backgroundColor: '#D91A22',
        boxSizing: 'border-box',
      }}
      className={`relative flex flex-col justify-between overflow-hidden select-none text-white ${
        forPrint
          ? showCutGuide
            ? 'outline outline-1 outline-slate-300'
            : ''
          : 'shadow-sm ring-1 ring-black/10'
      }`}
    >
      {/* Subtle inner decorative border frame */}
      <div
        className="flex flex-col justify-between w-full h-full px-[0.13in] pt-[0.11in] pb-[0.09in]"
        style={{ boxSizing: 'border-box' }}
      >
        {/* Top Section: SPECIAL OFFER decorative italic lettering + optional visible Item Name */}
        <div className="flex flex-col items-center justify-center text-center pt-[0.01in] pb-[0.03in]">
          <div className="font-label-serif italic font-extrabold tracking-[0.04em] text-white uppercase leading-[0.95] drop-shadow-[0_1px_0_rgba(0,0,0,0.18)]">
            <span className="block text-[14.5pt]">SPECIAL</span>
            <span className="block text-[18pt] mt-[0.015in]">OFFER</span>
          </div>
          <div className="w-[1.25in] h-[1.5px] bg-white/75 mt-[0.045in]" />
          {trimmedName && (
            <p
              data-testid="offer-label-item-name"
              className={`font-label-sans font-bold text-white text-center w-full break-words line-clamp-2 overflow-hidden mt-[0.04in] ${getOfferItemNameSizeClass(
                trimmedName
              )}`}
            >
              {trimmedName}
            </p>
          )}
        </div>

        {/* Middle Price Boxes */}
        <div className="flex flex-col gap-[0.07in] flex-1 justify-center my-[0.02in]">
          {/* WAS PRICE BOX */}
          <div
            className="bg-white rounded-[3px] px-[0.1in] py-[0.06in] flex flex-col items-center justify-center text-center shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]"
            style={{ minHeight: trimmedName ? '0.54in' : '0.62in' }}
          >
            <span className="font-label-serif italic font-bold text-[#D91A22] text-[10.5pt] tracking-wider leading-none uppercase">
              WAS
            </span>
            <span
              className={`font-label-sans font-bold text-[#1E293B] tabular-nums line-through decoration-[#D91A22] decoration-[2px] mt-[0.04in] whitespace-nowrap ${getWasPriceSizeClass(
                formattedWas
              )}`}
            >
              {formattedWas}
            </span>
          </div>

          {/* NOW PRICE BOX (Significantly larger & more prominent) */}
          <div
            className="bg-white rounded-[3px] px-[0.1in] py-[0.08in] flex flex-col items-center justify-center text-center shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] flex-1"
            style={{ minHeight: trimmedName ? '0.86in' : '0.98in' }}
          >
            <span className="font-label-serif italic font-extrabold text-[#D91A22] text-[12.5pt] tracking-wider leading-none uppercase">
              NOW
            </span>
            <span
              className={`font-label-sans font-extrabold text-[#0F172A] tabular-nums mt-[0.05in] whitespace-nowrap tracking-normal ${getNowPriceSizeClass(
                formattedNow
              )}`}
            >
              {formattedNow}
            </span>
          </div>
        </div>

        {/* Bottom Expiry Date (rendered only when provided) */}
        {formattedExpiry ? (
          <div className="pt-[0.04in] pb-[0.01in] text-center">
            <p
              data-testid="offer-label-expiry"
              className="font-label-sans text-[8pt] font-semibold tracking-[0.02em] text-white tabular-nums leading-tight"
            >
              Expiry: {formattedExpiry}
            </p>
          </div>
        ) : (
          <div className="pt-[0.04in]" aria-hidden="true" />
        )}
      </div>
    </div>
  );
};
