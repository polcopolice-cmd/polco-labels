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
  if (len <= 7) return 'text-[22pt] leading-none';
  if (len <= 10) return 'text-[18pt] leading-none';
  if (len <= 13) return 'text-[14.5pt] leading-tight';
  return 'text-[12pt] leading-tight';
}

function getWasPriceSizeClass(formattedPrice: string): string {
  const len = formattedPrice.length;
  if (len <= 10) return 'text-[11pt] leading-none';
  return 'text-[9.5pt] leading-none';
}

export const OfferLabelCard: React.FC<OfferLabelCardProps> = ({
  entry,
  showCurrencySymbol,
  showReference = false,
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

  const formattedExpiry = formatExpiryDate(entry.expiryDate);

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
        className="flex flex-col justify-between w-full h-full px-[0.13in] pt-[0.14in] pb-[0.1in]"
        style={{ boxSizing: 'border-box' }}
      >
        {/* Top Section: SPECIAL OFFER decorative italic lettering */}
        <div className="flex flex-col items-center justify-center text-center pt-[0.02in] pb-[0.06in]">
          <div className="font-label-serif italic font-extrabold tracking-[0.04em] text-white uppercase leading-[0.96] drop-shadow-[0_1px_0_rgba(0,0,0,0.18)]">
            <span className="block text-[15pt]">SPECIAL</span>
            <span className="block text-[19pt] mt-[0.02in]">OFFER</span>
          </div>
          <div className="w-[1.25in] h-[1.5px] bg-white/75 mt-[0.06in]" />
        </div>

        {/* Middle Price Boxes */}
        <div className="flex flex-col gap-[0.09in] flex-1 justify-center my-[0.02in]">
          {/* WAS PRICE BOX */}
          <div
            className="bg-white rounded-[3px] px-[0.1in] py-[0.07in] flex flex-col items-center justify-center text-center shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]"
            style={{ minHeight: '0.62in' }}
          >
            <span className="font-label-serif italic font-bold text-[#D91A22] text-[10.5pt] tracking-wider leading-none uppercase">
              WAS
            </span>
            <span
              className={`font-label-sans font-bold text-[#1E293B] tabular-nums line-through decoration-[#D91A22] decoration-[2px] mt-[0.05in] whitespace-nowrap ${getWasPriceSizeClass(
                formattedWas
              )}`}
            >
              {formattedWas}
            </span>
          </div>

          {/* NOW PRICE BOX (Significantly larger & more prominent) */}
          <div
            className="bg-white rounded-[3px] px-[0.1in] py-[0.09in] flex flex-col items-center justify-center text-center shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] flex-1"
            style={{ minHeight: '0.98in' }}
          >
            <span className="font-label-serif italic font-extrabold text-[#D91A22] text-[13pt] tracking-wider leading-none uppercase">
              NOW
            </span>
            <span
              className={`font-label-sans font-extrabold text-[#0F172A] tabular-nums mt-[0.07in] whitespace-nowrap tracking-normal ${getNowPriceSizeClass(
                formattedNow
              )}`}
            >
              {formattedNow}
            </span>
          </div>
        </div>

        {/* Bottom Expiry Date */}
        <div className="pt-[0.06in] pb-[0.02in] text-center">
          {showReference && (entry.itemName.trim() || entry.productCode.trim()) && (
            <p className="text-[6.5pt] text-white/90 font-medium truncate leading-tight mb-[1px]">
              {[entry.itemName.trim(), entry.productCode.trim()].filter(Boolean).join(' · ')}
            </p>
          )}
          <p className="font-label-sans text-[8pt] font-semibold tracking-[0.02em] text-white tabular-nums leading-tight">
            Expiry: {formattedExpiry}
          </p>
        </div>
      </div>
    </div>
  );
};
