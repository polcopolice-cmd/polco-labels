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
