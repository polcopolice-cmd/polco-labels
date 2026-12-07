import type { OfferLabelEntry, RackLabelEntry } from '../types/labels';
import {
  floorDiscountedPrice,
  parseDiscountPercent,
  parsePriceValue,
} from './formatting';

export interface BulkOfferParseResult {
  entries: OfferLabelEntry[];
  errors: { lineNumber: number; raw: string; reason: string }[];
}

export interface BulkRackParseResult {
  entries: RackLabelEntry[];
  errors: { lineNumber: number; raw: string; reason: string }[];
}

function makeId(prefix: string, index: number): string {
  return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Normalizes YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY into YYYY-MM-DD, or null if invalid.
 */
export function normalizeDateInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const month = Number(m);
    const day = Number(d);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    return null;
  }

  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const month = Number(m);
    const day = Number(d);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    return null;
  }

  return null;
}

function splitLineColumns(line: string): string[] {
  if (line.includes('\t')) {
    return line.split('\t').map((c) => c.trim());
  }
  if (line.includes(',')) {
    return line.split(',').map((c) => c.trim());
  }
  if (line.includes('|')) {
    return line.split('|').map((c) => c.trim());
  }
  return line.split(/\s{2,}/).map((c) => c.trim());
}

/**
 * Parses pasted lines into OfferLabelEntry items.
 * Supported column layouts per line (comma, tab, or pipe separated):
 * - 2 columns: WAS, NOW
 * - 3 columns: WAS, NOW, Expiry OR Item Name, WAS, NOW
 * - 4 columns: Item Name, WAS, NOW, Expiry OR Item Name, Product Code, WAS, NOW
 * - 5 columns: Item Name, Product Code, WAS, NOW, Expiry (Expiry may be empty)
 */
export function parseBulkOfferText(text: string): BulkOfferParseResult {
  const lines = text.split(/\r?\n/);
  const entries: OfferLabelEntry[] = [];
  const errors: { lineNumber: number; raw: string; reason: string }[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const cols = splitLineColumns(trimmed);
    let itemName = '';
    let productCode = '';
    let wasRaw = '';
    let nowRaw = '';
    let expiryRaw = '';

    if (cols.length === 2) {
      [wasRaw, nowRaw] = cols;
    } else if (cols.length === 3) {
      const thirdIsDate = normalizeDateInput(cols[2]) !== null;
      if (
        thirdIsDate ||
        (parsePriceValue(cols[0]) !== null && parsePriceValue(cols[2]) === null)
      ) {
        [wasRaw, nowRaw, expiryRaw] = cols;
      } else {
        [itemName, wasRaw, nowRaw] = cols;
      }
    } else if (cols.length === 4) {
      const fourthIsDate = normalizeDateInput(cols[3]) !== null;
      if (fourthIsDate) {
        [itemName, wasRaw, nowRaw, expiryRaw] = cols;
      } else if (
        parsePriceValue(cols[2]) !== null &&
        parsePriceValue(cols[3]) !== null
      ) {
        [itemName, productCode, wasRaw, nowRaw] = cols;
      } else {
        [itemName, wasRaw, nowRaw, expiryRaw] = cols;
      }
    } else if (cols.length >= 5) {
      [itemName, productCode, wasRaw, nowRaw, expiryRaw] = cols;
    } else {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason:
          'Expected 2 to 5 columns (WAS, NOW[, Expiry] or Item, Code, WAS, NOW[, Expiry])',
      });
      return;
    }

    const wasNum = parsePriceValue(wasRaw);
    const nowNum = parsePriceValue(nowRaw);
    const hasExpiry = expiryRaw.trim().length > 0;
    const normalizedDate = hasExpiry ? normalizeDateInput(expiryRaw) : '';

    if (wasNum === null) {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: `Invalid WAS price "${wasRaw}"`,
      });
      return;
    }
    if (nowNum === null) {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: `Invalid NOW price "${nowRaw}"`,
      });
      return;
    }
    if (hasExpiry && !normalizedDate) {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: `Invalid expiry date "${expiryRaw}" (use DD/MM/YYYY or YYYY-MM-DD)`,
      });
      return;
    }

    entries.push({
      id: makeId('offer', idx),
      itemName,
      productCode,
      wasPrice: wasNum.toFixed(2),
      nowPrice: nowNum.toFixed(2),
      expiryDate: normalizedDate ?? '',
    });
  });

  return { entries, errors };
}

/**
 * Parses pasted lines into RackLabelEntry items.
 * Supported column layouts per line (comma, tab, or pipe separated):
 * - 1 column: Price (e.g. 48.00)
 * - 2 columns: Item Name, Price
 * - 3 columns: Item Name, Product Code, Price
 */
export function parseBulkRackText(text: string): BulkRackParseResult {
  const lines = text.split(/\r?\n/);
  const entries: RackLabelEntry[] = [];
  const errors: { lineNumber: number; raw: string; reason: string }[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const cols = splitLineColumns(trimmed);
    let itemName = '';
    let productCode = '';
    let priceRaw = '';

    if (cols.length === 1) {
      [priceRaw] = cols;
    } else if (cols.length === 2) {
      [itemName, priceRaw] = cols;
    } else if (cols.length >= 3) {
      [itemName, productCode, priceRaw] = cols;
    }

    const priceNum = parsePriceValue(priceRaw);
    if (priceNum === null) {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: `Invalid price "${priceRaw}"`,
      });
      return;
    }

    entries.push({
      id: makeId('rack', idx),
      itemName,
      productCode,
      rackPrice: priceNum.toFixed(2),
    });
  });

  return { entries, errors };
}

export function createDuplicatedOffer(source: OfferLabelEntry): OfferLabelEntry {
  return {
    ...source,
    id: makeId('offer', Math.floor(Math.random() * 1000)),
  };
}

export function createDuplicatedRack(source: RackLabelEntry): RackLabelEntry {
  return {
    ...source,
    id: makeId('rack', Math.floor(Math.random() * 1000)),
  };
}

export interface BulkNewArrivalParseResult {
  entries: import('../types/labels').NewArrivalLabelEntry[];
  errors: { lineNumber: number; raw: string; reason: string }[];
}

/**
 * Parses pasted lines into NewArrivalLabelEntry items.
 * Supported column layouts per line (comma, tab, or pipe separated):
 * - 1 column: Price (e.g. 48.00)
 * - 2 columns: Item Name, Price
 * - 3 columns: Item Name, Product Code, Price
 */
export function parseBulkNewArrivalText(text: string): BulkNewArrivalParseResult {
  const lines = text.split(/\r?\n/);
  const entries: import('../types/labels').NewArrivalLabelEntry[] = [];
  const errors: { lineNumber: number; raw: string; reason: string }[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const cols = splitLineColumns(trimmed);
    let itemName = '';
    let productCode = '';
    let priceRaw = '';

    if (cols.length === 1) {
      [priceRaw] = cols;
    } else if (cols.length === 2) {
      [itemName, priceRaw] = cols;
    } else if (cols.length >= 3) {
      [itemName, productCode, priceRaw] = cols;
    }

    const priceNum = parsePriceValue(priceRaw);
    if (priceNum === null) {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: `Invalid price "${priceRaw}"`,
      });
      return;
    }

    entries.push({
      id: makeId('arrival', idx),
      itemName,
      productCode,
      price: priceNum.toFixed(2),
    });
  });

  return { entries, errors };
}

export function createDuplicatedNewArrival(
  source: import('../types/labels').NewArrivalLabelEntry
): import('../types/labels').NewArrivalLabelEntry {
  return {
    ...source,
    id: makeId('arrival', Math.floor(Math.random() * 1000)),
  };
}

export interface BulkDiscountRackParseResult {
  entries: import('../types/labels').DiscountRackLabelEntry[];
  errors: { lineNumber: number; raw: string; reason: string }[];
}

/**
 * Parses pasted lines into DiscountRackLabelEntry items with auto-calculation.
 * Supported column layouts per line (comma, tab, or pipe separated):
 * - 2 columns: Original Price, Discount %
 * - 3 columns: Item Name, Original Price, Discount %
 * - 4 columns: Item Name, Product Code, Original Price, Discount %
 */
export function parseBulkDiscountRackText(text: string): BulkDiscountRackParseResult {
  const lines = text.split(/\r?\n/);
  const entries: import('../types/labels').DiscountRackLabelEntry[] = [];
  const errors: { lineNumber: number; raw: string; reason: string }[] = [];

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const cols = splitLineColumns(trimmed);
    let itemName = '';
    let productCode = '';
    let wasRaw = '';
    let discountRaw = '';

    if (cols.length === 2) {
      [wasRaw, discountRaw] = cols;
    } else if (cols.length === 3) {
      [itemName, wasRaw, discountRaw] = cols;
    } else if (cols.length >= 4) {
      [itemName, productCode, wasRaw, discountRaw] = cols;
    } else {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason:
          'Expected 2 to 4 columns (Original Price, Discount % — or Item, [Code], Original Price, Discount %)',
      });
      return;
    }

    const wasNum = parsePriceValue(wasRaw);
    if (wasNum === null) {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: `Invalid original price "${wasRaw}"`,
      });
      return;
    }

    const cleanPctStr = discountRaw.replace(/%$/, '').trim();
    const pctNum = cleanPctStr === '' ? 0 : parseDiscountPercent(cleanPctStr);
    if (pctNum === null) {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: `Invalid discount percentage "${discountRaw}" (must be 0–100)`,
      });
      return;
    }

    const flooredFinal = floorDiscountedPrice(wasNum * (1 - pctNum / 100));

    entries.push({
      id: makeId('discount', idx),
      itemName,
      productCode,
      wasPrice: wasNum.toFixed(2),
      discountPercent: cleanPctStr,
      nowPrice: flooredFinal.toFixed(2),
      autoCalculate: true,
    });
  });

  return { entries, errors };
}

export function createDuplicatedDiscountRack(
  source: import('../types/labels').DiscountRackLabelEntry
): import('../types/labels').DiscountRackLabelEntry {
  return {
    ...source,
    id: makeId('discount', Math.floor(Math.random() * 1000)),
  };
}

