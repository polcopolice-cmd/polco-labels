import type {
  OfferLabelEntry,
  OfferValidationErrors,
  RackLabelEntry,
  RackValidationErrors,
} from '../types/labels';

/**
 * Parses a price string into a finite positive number, or null if invalid.
 */
export function parsePriceValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;
    return numeric;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

/**
 * Formats a numeric or string price into Maldives currency (MVR) or plain decimal string.
 */
export function formatMvrPrice(raw: string | number, showCurrencySymbol: boolean): string {
  const num = typeof raw === 'number' ? raw : parsePriceValue(raw);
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
 * Item Name and Product Code are strictly optional.
 * WAS Price, NOW Price, and Expiry Date are required.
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

  if (!entry.expiryDate.trim()) {
    errors.expiryDate = 'Expiry date is required';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.expiryDate.trim())) {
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
 * Computes responsive font-size classes for a 1in x 0.5in rack label.
 * When itemName is blank, uses larger standalone price sizing.
 * When itemName is present, scales long names down to fit above the price without overflowing.
 */
export function getRackLabelTypography(
  itemName: string,
  formattedPrice: string
): RackLabelTypography {
  const trimmedName = itemName.trim();
  const hasItemName = trimmedName.length > 0;
  const priceLen = formattedPrice.length;

  if (!hasItemName) {
    let priceClass = 'text-[7.2pt]';
    if (priceLen <= 6) priceClass = 'text-[12pt]';
    else if (priceLen <= 9) priceClass = 'text-[10pt]';
    else if (priceLen <= 12) priceClass = 'text-[8.5pt]';

    return {
      hasItemName: false,
      itemNameClass: '',
      priceClass,
    };
  }

  const nameLen = trimmedName.length;
  let itemNameClass = 'text-[4.2pt] leading-[1.05]';
  if (nameLen <= 13) itemNameClass = 'text-[6.8pt] leading-[1.08]';
  else if (nameLen <= 20) itemNameClass = 'text-[5.8pt] leading-[1.08]';
  else if (nameLen <= 30) itemNameClass = 'text-[5.1pt] leading-[1.06]';
  else if (nameLen <= 42) itemNameClass = 'text-[4.6pt] leading-[1.05]';

  let priceClass = 'text-[6.8pt]';
  if (priceLen <= 6) priceClass = 'text-[10.5pt]';
  else if (priceLen <= 9) priceClass = 'text-[9.2pt]';
  else if (priceLen <= 12) priceClass = 'text-[7.8pt]';

  return {
    hasItemName: true,
    itemNameClass,
    priceClass,
  };
}

