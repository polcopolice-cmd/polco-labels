import type {
  DiscountRackSize,
  OfferLabelEntry,
  OfferValidationErrors,
  RackLabelEntry,
  RackValidationErrors,
} from '../types/labels';

function normalizeNumericToken(raw: string): string | null {
  let cleaned = raw.trim();
  if (!cleaned) return null;
  cleaned = cleaned.replace(/^mvr\s+/i, '').trim();
  if (!cleaned) return null;
  // Strip thousands-grouping commas when present in standard digits
  if (cleaned.includes(',')) {
    if (!/^\d{1,3}(?:,\d{3})*(?:\.\d*)?$/.test(cleaned)) {
      return null;
    }
    cleaned = cleaned.replace(/,/g, '');
  }
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * Parses a price string into a finite positive number, or null if invalid.
 */
export function parsePriceValue(raw: string): number | null {
  const normalized = normalizeNumericToken(raw);
  if (normalized === null) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

/**
 * Formats a numeric or string price into Maldives currency (MVR) or plain decimal string.
 */
export function formatMvrPrice(raw: string | number, showCurrencySymbol: boolean): string {
  const num =
    typeof raw === 'number'
      ? Number.isFinite(raw) && raw >= 0
        ? raw
        : null
      : parseNonNegativePriceValue(raw);
  if (num === null) {
    return showCurrencySymbol ? 'MVR 0.00' : '0.00';
  }
  const formattedNumber = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return showCurrencySymbol ? `MVR ${formattedNumber}` : formattedNumber;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into DD/MM/YYYY for label display.
 */
export function formatExpiryDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  if (!trimmed) return '--/--/----';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/**
 * Validates a single Offer Label entry.
 * Item Name, Product Code, and Expiry Date are optional.
 * WAS Price and NOW Price are required.
 */
export function validateOfferEntry(entry: OfferLabelEntry): OfferValidationErrors {
  const errors: OfferValidationErrors = {};

  if (!entry.wasPrice.trim()) {
    errors.wasPrice = 'WAS price is required';
  } else if (parsePriceValue(entry.wasPrice) === null) {
    errors.wasPrice = 'Enter a valid price greater than 0';
  }

  if (!entry.nowPrice.trim()) {
    errors.nowPrice = 'NOW price is required';
  } else if (parsePriceValue(entry.nowPrice) === null) {
    errors.nowPrice = 'Enter a valid price greater than 0';
  }

  if (
    entry.expiryDate.trim() &&
    !/^\d{4}-\d{2}-\d{2}$/.test(entry.expiryDate.trim())
  ) {
    errors.expiryDate = 'Enter a valid date';
  }

  return errors;
}

/**
 * Validates a single Rack Label entry.
 * Item Name and Product Code are strictly optional.
 * Rack Price is required.
 */
export function validateRackEntry(entry: RackLabelEntry): RackValidationErrors {
  const errors: RackValidationErrors = {};

  if (!entry.rackPrice.trim()) {
    errors.rackPrice = 'Rack price is required';
  } else if (parsePriceValue(entry.rackPrice) === null) {
    errors.rackPrice = 'Enter a valid price greater than 0';
  }

  return errors;
}

export function isOfferEntryValid(entry: OfferLabelEntry): boolean {
  return Object.keys(validateOfferEntry(entry)).length === 0;
}

export function isRackEntryValid(entry: RackLabelEntry): boolean {
  return Object.keys(validateRackEntry(entry)).length === 0;
}

export interface RackLabelTypography {
  hasItemName: boolean;
  itemNameClass: string;
  priceClass: string;
}

/**
 * Computes responsive font-size classes for a 1.5in x 1in rack label.
 * Uses large, high-visibility fonts for shelf readability while preventing overflow.
 */
export function getRackLabelTypography(
  itemName: string,
  formattedPrice: string
): RackLabelTypography {
  const trimmedName = itemName.trim();
  const hasItemName = trimmedName.length > 0;
  const priceLen = formattedPrice.length;

  if (!hasItemName) {
    let priceClass = 'text-[10.5pt]';
    if (priceLen <= 5) priceClass = 'text-[22pt]';
    else if (priceLen <= 8) priceClass = 'text-[17.5pt]';
    else if (priceLen <= 10) priceClass = 'text-[15.5pt]';
    else if (priceLen <= 13) priceClass = 'text-[12.5pt]';

    return {
      hasItemName: false,
      itemNameClass: '',
      priceClass,
    };
  }

  const nameLen = trimmedName.length;
  let itemNameClass = 'text-[6.8pt] leading-[1.05]';
  if (nameLen <= 14) itemNameClass = 'text-[11pt] leading-[1.12]';
  else if (nameLen <= 22) itemNameClass = 'text-[9.5pt] leading-[1.1]';
  else if (nameLen <= 32) itemNameClass = 'text-[8.5pt] leading-[1.08]';
  else if (nameLen <= 44) itemNameClass = 'text-[7.5pt] leading-[1.06]';

  let priceClass = 'text-[10pt]';
  if (priceLen <= 5) priceClass = 'text-[19pt]';
  else if (priceLen <= 8) priceClass = 'text-[16pt]';
  else if (priceLen <= 10) priceClass = 'text-[14.5pt]';
  else if (priceLen <= 13) priceClass = 'text-[12pt]';

  return {
    hasItemName: true,
    itemNameClass,
    priceClass,
  };
}

/**
 * Validates a single New Arrival Label entry.
 * Item Name and Product Code are optional.
 * Price is required.
 */
export function validateNewArrivalEntry(entry: {
  price: string;
}): { price?: string } {
  const errors: { price?: string } = {};

  if (!entry.price.trim()) {
    errors.price = 'Price is required';
  } else if (parsePriceValue(entry.price) === null) {
    errors.price = 'Enter a valid price greater than 0';
  }

  return errors;
}

export function isNewArrivalEntryValid(entry: { price: string }): boolean {
  return Object.keys(validateNewArrivalEntry(entry)).length === 0;
}

export interface NewArrivalTypography {
  hasItemName: boolean;
  itemNameClass: string;
  priceClass: string;
}

/**
 * Computes responsive high-visibility typography classes for a 2in x 2in New Arrival label.
 */
export function getNewArrivalTypography(
  itemName: string,
  formattedPrice: string
): NewArrivalTypography {
  const trimmedName = itemName.trim();
  const hasItemName = trimmedName.length > 0;
  const nameLen = trimmedName.length;
  const priceLen = formattedPrice.length;

  let itemNameClass = '';
  if (hasItemName) {
    if (nameLen <= 18) itemNameClass = 'text-[11pt] leading-[1.16]';
    else if (nameLen <= 30) itemNameClass = 'text-[9.5pt] leading-[1.14]';
    else if (nameLen <= 44) itemNameClass = 'text-[8.5pt] leading-[1.12]';
    else itemNameClass = 'text-[7.5pt] leading-[1.1]';
  }

  let priceClass = 'text-[11pt]';
  if (!hasItemName) {
    if (priceLen <= 6) priceClass = 'text-[24pt]';
    else if (priceLen <= 9) priceClass = 'text-[15.5pt]';
    else if (priceLen <= 11) priceClass = 'text-[14pt]';
    else if (priceLen <= 14) priceClass = 'text-[12pt]';
  } else {
    if (priceLen <= 6) priceClass = 'text-[21pt]';
    else if (priceLen <= 9) priceClass = 'text-[15pt]';
    else if (priceLen <= 11) priceClass = 'text-[13.5pt]';
    else if (priceLen <= 14) priceClass = 'text-[11.5pt]';
    else priceClass = 'text-[10.5pt]';
  }

  return {
    hasItemName,
    itemNameClass,
    priceClass,
  };
}

/**
 * Parses a discount percentage string (0–100 inclusive). Returns null if invalid or out of range.
 */
export function parseDiscountPercent(raw: string): number | null {
  const trimmed = raw.trim().replace(/%$/, '').trim();
  if (!trimmed || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return null;
  }
  return num;
}

/**
 * Parses a finite non-negative price (>= 0).
 */
export function parseNonNegativePriceValue(raw: string): number | null {
  const normalized = normalizeNumericToken(raw);
  if (normalized === null) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

/**
 * Formats a discount percentage cleanly (e.g. "20" -> "20% OFF", "12.5" -> "12.5% OFF").
 */
export function formatDiscountPercentBadge(raw: string): string | null {
  const pct = parseDiscountPercent(raw);
  if (pct === null || pct <= 0) return null;
  const clean = Number.isInteger(pct)
    ? pct.toString()
    : Number(pct.toFixed(4)).toString();
  return `${clean}% OFF`;
}

/**
 * Rounds a calculated currency amount DOWN to the nearest whole currency amount (MVR 1.00).
 * Normalizes floating-point representation to 6 decimals first so exact values like
 * 100 * (1 - 80 / 100) = 19.999999999999996 do not falsely floor to 19.
 */
export function floorDiscountedPrice(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const normalized = Number(value.toFixed(6));
  return Math.max(0, Math.floor(normalized));
}

/**
 * Calculates the implied discount percentage string (without % sign) from WAS and NOW prices,
 * rounded to a clean whole-number percentage (no decimals like 5.5%).
 * Returns null if prices are invalid, or '0' when NOW >= WAS.
 */
export function calculateImpliedDiscountPercent(
  wasPriceRaw: string,
  nowPriceRaw: string
): string | null {
  const wasNum = parsePriceValue(wasPriceRaw);
  const nowNum = parseNonNegativePriceValue(nowPriceRaw);
  if (wasNum === null || nowNum === null) return null;
  if (nowNum >= wasNum) return '0';

  const impliedPct = Number((((wasNum - nowNum) / wasNum) * 100).toFixed(6));
  const rounded = Math.round(impliedPct);
  if (rounded <= 0) return '0';
  if (rounded > 100) return '100';
  return rounded.toString();
}

/**
 * Resolves the percentage badge to show on a Discount Rack label.
 * In Auto Mode (preferExplicit = true), displays the exact percentage the user wrote
 * (whenever WAS > NOW or prices are still being typed). In Manual Mode (preferExplicit = false),
 * derives a clean whole-number percentage from WAS and NOW prices.
 */
export function resolveDiscountPercentBadge(
  discountPercentRaw: string,
  wasPriceRaw: string,
  nowPriceRaw: string,
  preferExplicit = true
): string | null {
  const wasNum = parsePriceValue(wasPriceRaw);
  const nowNum = parseNonNegativePriceValue(nowPriceRaw);

  if (wasNum !== null && nowNum !== null && wasNum <= nowNum) {
    return null;
  }

  if (preferExplicit) {
    const explicit = formatDiscountPercentBadge(discountPercentRaw);
    if (explicit) return explicit;
  }

  if (wasNum !== null && nowNum !== null) {
    const implied = calculateImpliedDiscountPercent(wasPriceRaw, nowPriceRaw);
    if (!implied || implied === '0') return null;
    return `${implied}% OFF`;
  }

  return formatDiscountPercentBadge(discountPercentRaw);
}

/**
 * Calculates Final Price in AUTO MODE:
 * Final Price = FLOOR(Original Price * (1 - Discount Percentage / 100))
 * rounded DOWN to the nearest whole MVR with two decimal places (.00).
 * Returns null if inputs are invalid.
 */
export function calculateDiscountedPrice(
  wasPriceRaw: string,
  discountPercentRaw: string
): string | null {
  const wasNum = parsePriceValue(wasPriceRaw);
  if (wasNum === null) return null;

  const trimmedPct = discountPercentRaw.trim();
  const pct = trimmedPct === '' ? 0 : parseDiscountPercent(trimmedPct);
  if (pct === null) return null;

  const rawFinal = wasNum * (1 - pct / 100);
  const floored = floorDiscountedPrice(rawFinal);
  return floored.toFixed(2);
}

/**
 * Validates a single Discount Rack Label entry.
 * Item Name, Product Code, and Discount Percentage (%) are optional.
 * Original Price (WAS) is required (> 0).
 * Discount Percentage, when entered, must be 0–100.
 * Final Price (NOW) must be valid non-negative (> 0 unless 100% discount).
 */
export function validateDiscountRackEntry(entry: {
  wasPrice: string;
  discountPercent: string;
  nowPrice: string;
  autoCalculate: boolean;
}): { wasPrice?: string; discountPercent?: string; nowPrice?: string } {
  const errors: {
    wasPrice?: string;
    discountPercent?: string;
    nowPrice?: string;
  } = {};

  if (!entry.wasPrice.trim()) {
    errors.wasPrice = 'Original price is required';
  } else if (parsePriceValue(entry.wasPrice) === null) {
    errors.wasPrice = 'Enter a valid price greater than 0';
  }

  const trimmedPct = entry.discountPercent.trim();
  if (trimmedPct) {
    const pct = parseDiscountPercent(trimmedPct);
    if (pct === null) {
      errors.discountPercent = 'Discount must be between 0% and 100%';
    }
  }

  if (entry.autoCalculate) {
    const computed = calculateDiscountedPrice(entry.wasPrice, entry.discountPercent);
    if (computed === null && !errors.wasPrice && !errors.discountPercent) {
      errors.nowPrice = 'Final price could not be calculated';
    }
  } else {
    if (!entry.nowPrice.trim()) {
      errors.nowPrice = 'Final price is required';
    } else {
      const nowNum = parseNonNegativePriceValue(entry.nowPrice);
      if (nowNum === null) {
        errors.nowPrice = 'Enter a valid non-negative price';
      } else if (nowNum === 0 && parseDiscountPercent(trimmedPct) !== 100) {
        errors.nowPrice = 'Enter a valid price greater than 0';
      }
    }
  }

  return errors;
}

export function isDiscountRackEntryValid(entry: {
  wasPrice: string;
  discountPercent: string;
  nowPrice: string;
  autoCalculate: boolean;
}): boolean {
  return Object.keys(validateDiscountRackEntry(entry)).length === 0;
}

export interface DiscountRackTypography {
  hasItemName: boolean;
  itemNameClass: string;
  wasPriceClass: string;
  nowPriceClass: string;
}

/**
 * Computes responsive high-visibility typography classes for a Discount Rack label ('2x3' portrait or '3x2' landscape).
 */
export function getDiscountRackTypography(
  itemName: string,
  formattedWas: string,
  formattedNow: string,
  size: DiscountRackSize = '2x3'
): DiscountRackTypography {
  const trimmedName = itemName.trim();
  const hasItemName = trimmedName.length > 0;
  const nameLen = trimmedName.length;
  const wasLen = formattedWas.length;
  const nowLen = formattedNow.length;

  if (size === '3x2') {
    let itemNameClass = '';
    if (hasItemName) {
      if (nameLen <= 24) itemNameClass = 'text-[10.5pt] leading-[1.14]';
      else if (nameLen <= 40) itemNameClass = 'text-[9.2pt] leading-[1.12]';
      else itemNameClass = 'text-[8pt] leading-[1.08]';
    }

    let wasPriceClass = 'text-[10pt] leading-none';
    if (wasLen >= 13) wasPriceClass = 'text-[7.2pt] leading-none';
    else if (wasLen >= 10) wasPriceClass = 'text-[8.2pt] leading-none';
    else if (wasLen >= 8) wasPriceClass = 'text-[9pt] leading-none';

    let nowPriceClass = 'text-[23pt] leading-none';
    if (nowLen <= 6) nowPriceClass = 'text-[25pt] leading-none';
    else if (nowLen <= 9) nowPriceClass = 'text-[20pt] leading-none';
    else if (nowLen <= 12) nowPriceClass = 'text-[16.5pt] leading-none';
    else nowPriceClass = 'text-[12.5pt] leading-tight';

    return {
      hasItemName,
      itemNameClass,
      wasPriceClass,
      nowPriceClass,
    };
  }

  let itemNameClass = '';
  if (hasItemName) {
    if (nameLen <= 18) itemNameClass = 'text-[9.5pt] leading-[1.14]';
    else if (nameLen <= 30) itemNameClass = 'text-[8.5pt] leading-[1.12]';
    else itemNameClass = 'text-[7.5pt] leading-[1.08]';
  }

  let wasPriceClass = 'text-[11pt] leading-none';
  if (wasLen > 13) wasPriceClass = 'text-[8.5pt] leading-none';
  else if (wasLen > 10) wasPriceClass = 'text-[9.5pt] leading-none';

  let nowPriceClass = 'text-[21pt] leading-none';
  if (nowLen <= 7) nowPriceClass = 'text-[21pt] leading-none';
  else if (nowLen <= 10) nowPriceClass = 'text-[17.5pt] leading-none';
  else if (nowLen <= 13) nowPriceClass = 'text-[14pt] leading-tight';
  else nowPriceClass = 'text-[11.5pt] leading-tight';

  return {
    hasItemName,
    itemNameClass,
    wasPriceClass,
    nowPriceClass,
  };
}

