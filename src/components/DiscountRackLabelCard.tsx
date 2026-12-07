import React from 'react';
import type {
  DiscountRackLabelEntry,
  DiscountRackSize,
} from '../types/labels';
import {
  calculateDiscountedPrice,
  formatMvrPrice,
  getDiscountRackTypography,
  parseNonNegativePriceValue,
  parsePriceValue,
  resolveDiscountPercentBadge,
} from '../utils/formatting';

interface DiscountRackLabelCardProps {
  entry: DiscountRackLabelEntry;
  showCurrencySymbol: boolean;
  size?: DiscountRackSize;
  forPrint?: boolean;
  showCutGuide?: boolean;
}

export const DiscountRackLabelCard: React.FC<DiscountRackLabelCardProps> = ({
  entry,
  showCurrencySymbol,
  size = '2x3',
  forPrint = false,
  showCutGuide = false,
}) => {
  const hasWas = parsePriceValue(entry.wasPrice) !== null;
  const formattedWas = hasWas
    ? formatMvrPrice(entry.wasPrice, showCurrencySymbol)
    : showCurrencySymbol
      ? 'MVR --.--'
      : '--.--';

  const resolvedNowRaw = entry.autoCalculate
    ? (calculateDiscountedPrice(entry.wasPrice, entry.discountPercent) ?? '')
    : entry.nowPrice;

  const hasNow = parseNonNegativePriceValue(resolvedNowRaw) !== null;
  const formattedNow = hasNow
    ? formatMvrPrice(resolvedNowRaw, showCurrencySymbol)
    : showCurrencySymbol
      ? 'MVR --.--'
      : '--.--';

  const percentBadge = resolveDiscountPercentBadge(
    entry.discountPercent,
    entry.wasPrice,
    resolvedNowRaw,
    entry.autoCalculate || entry.discountPercent.trim() !== ''
  );
  const trimmedName = entry.itemName.trim();
  const typo = getDiscountRackTypography(
    trimmedName,
    formattedWas,
    formattedNow,
    size
  );

  if (size === '3x2') {
    return (
      <div
        data-testid="discount-rack-label-card"
        data-size="3x2"
        style={{
          width: '3in',
          height: '2in',
          backgroundColor: '#FACC15',
          boxSizing: 'border-box',
        }}
        className={`relative flex flex-col justify-between overflow-hidden select-none text-[#0F172A] ${
          forPrint
            ? showCutGuide
              ? 'outline outline-1 outline-slate-400'
              : ''
            : 'shadow-sm ring-1 ring-black/15'
        }`}
      >
        <div
          className="flex flex-col justify-between w-full h-full px-[0.12in] py-[0.10in]"
          style={{
            boxSizing: 'border-box',
            border: '3px solid #D91A22',
          }}
        >
          {/* Top Row: Bold DISCOUNT Heading & Prominent Red Percentage Badge */}
          <div className="flex items-center justify-between gap-[0.08in]">
            <div className="flex items-center gap-[0.06in] min-w-0">
              <span className="inline-block bg-[#D91A22] text-white font-label-sans font-black tracking-[0.08em] uppercase leading-none px-[0.09in] py-[0.045in] rounded-[3px] text-[13.5pt]">
                DISCOUNT
              </span>
            </div>

            {percentBadge && (
              <div
                data-testid="discount-rack-percent-badge"
                className="bg-[#D91A22] text-white font-label-sans font-black tracking-[0.02em] uppercase leading-none px-[0.1in] py-[0.05in] rounded-[3px] text-[11.5pt] tabular-nums shrink-0 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]"
              >
                {percentBadge}
              </div>
            )}
          </div>

          {/* Optional Item Name */}
          {typo.hasItemName && (
            <div className="px-[0.02in] py-[0.03in] text-center">
              <p
                data-testid="discount-rack-item-name"
                className={`font-label-sans font-extrabold text-[#0F172A] break-words line-clamp-2 overflow-hidden ${typo.itemNameClass}`}
              >
                {trimmedName}
              </p>
            </div>
          )}

          {/* Side-by-Side White Price Section */}
          <div
            className="bg-white rounded-[4px] border-[2px] border-[#D91A22] flex items-stretch overflow-hidden flex-1"
            style={{
              minHeight: typo.hasItemName ? '0.88in' : '1.14in',
              marginTop: typo.hasItemName ? '0.02in' : '0.07in',
            }}
          >
            {/* WAS Price Column */}
            <div className="w-[38%] border-r-[1.5px] border-[#FECACA] bg-[#FFF5F5] px-[0.06in] py-[0.06in] flex flex-col items-center justify-center text-center">
              <span className="font-label-sans font-extrabold text-[#D91A22] text-[8.5pt] tracking-[0.08em] uppercase leading-none">
                WAS
              </span>
              <span
                data-testid="discount-rack-was-price"
                className={`font-label-sans font-bold text-[#334155] tabular-nums line-through decoration-[#D91A22] decoration-[2px] mt-[0.05in] whitespace-nowrap ${typo.wasPriceClass}`}
              >
                {formattedWas}
              </span>
            </div>

            {/* Final Discounted NOW Price Column */}
            <div className="flex-1 bg-white px-[0.08in] py-[0.06in] flex flex-col items-center justify-center text-center min-w-0">
              <span className="font-label-sans font-black text-[#D91A22] text-[9.5pt] tracking-[0.1em] uppercase leading-none">
                NOW
              </span>
              <span
                data-testid="discount-rack-now-price"
                className={`font-label-sans font-black text-[#0F172A] tabular-nums mt-[0.04in] whitespace-nowrap tracking-tight ${typo.nowPriceClass}`}
              >
                {formattedNow}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="discount-rack-label-card"
      data-size="2x3"
      style={{
        width: '2in',
        height: '3in',
        backgroundColor: '#FACC15',
        boxSizing: 'border-box',
      }}
      className={`relative flex flex-col justify-between overflow-hidden select-none text-[#0F172A] ${
        forPrint
          ? showCutGuide
            ? 'outline outline-1 outline-slate-400'
            : ''
          : 'shadow-sm ring-1 ring-black/15'
      }`}
    >
      {/* Crisp solid inner red accent frame */}
      <div
        className="flex flex-col justify-between w-full h-full px-[0.11in] py-[0.10in]"
        style={{
          boxSizing: 'border-box',
          border: '3px solid #D91A22',
        }}
      >
        {/* Top Section: Bold DISCOUNT Heading + Prominent Red Percentage Badge */}
        <div className="flex flex-col items-center text-center gap-[0.05in]">
          <div className="w-full bg-[#D91A22] text-white rounded-[3px] py-[0.05in] px-[0.06in] text-center">
            <span className="font-label-sans font-black tracking-[0.1em] uppercase leading-none text-[13pt]">
              DISCOUNT
            </span>
          </div>

          {percentBadge && (
            <div
              data-testid="discount-rack-percent-badge"
              className="w-full bg-[#D91A22] text-white rounded-[4px] py-[0.055in] px-[0.08in] flex items-center justify-center shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.4)]"
            >
              <span className="font-label-sans font-black tracking-[0.03em] uppercase leading-none text-[15.5pt] tabular-nums">
                {percentBadge}
              </span>
            </div>
          )}

          {/* Optional Item Name */}
          {typo.hasItemName && (
            <p
              data-testid="discount-rack-item-name"
              className={`font-label-sans font-extrabold text-[#0F172A] text-center w-full break-words line-clamp-2 overflow-hidden mt-[0.01in] ${typo.itemNameClass}`}
            >
              {trimmedName}
            </p>
          )}
        </div>

        {/* Stacked White Price Boxes for crisp 2in x 3in portrait hierarchy */}
        <div className="flex flex-col gap-[0.06in] flex-1 justify-end mt-[0.05in]">
          {/* WAS Price Box */}
          <div
            className="bg-[#FFF5F5] rounded-[4px] border-[1.5px] border-[#D91A22] px-[0.08in] py-[0.055in] flex flex-col items-center justify-center text-center"
            style={{ minHeight: typo.hasItemName ? '0.48in' : '0.56in' }}
          >
            <span className="font-label-sans font-extrabold text-[#D91A22] text-[8.5pt] tracking-[0.09em] uppercase leading-none">
              WAS
            </span>
            <span
              data-testid="discount-rack-was-price"
              className={`font-label-sans font-bold text-[#334155] tabular-nums line-through decoration-[#D91A22] decoration-[2px] mt-[0.035in] whitespace-nowrap ${typo.wasPriceClass}`}
            >
              {formattedWas}
            </span>
          </div>

          {/* Final Discounted NOW Price Box (Large, Bold White Section) */}
          <div
            className="bg-white rounded-[4px] border-[2px] border-[#D91A22] px-[0.08in] py-[0.07in] flex flex-col items-center justify-center text-center flex-1"
            style={{ minHeight: typo.hasItemName ? '0.78in' : '0.92in' }}
          >
            <span className="font-label-sans font-black text-[#D91A22] text-[10pt] tracking-[0.12em] uppercase leading-none">
              NOW
            </span>
            <span
              data-testid="discount-rack-now-price"
              className={`font-label-sans font-black text-[#0F172A] tabular-nums mt-[0.04in] whitespace-nowrap tracking-tight ${typo.nowPriceClass}`}
            >
              {formattedNow}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
