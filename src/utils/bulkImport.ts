import type { OfferLabelEntry, RackLabelEntry } from '../types/labels';
import { parsePriceValue } from './formatting';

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
 * - 3 columns: WAS, NOW, Expiry
 * - 4 columns: Item Name, WAS, NOW, Expiry
 * - 5 columns: Item Name, Product Code, WAS, NOW, Expiry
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

    if (cols.length === 3) {
      [wasRaw, nowRaw, expiryRaw] = cols;
    } else if (cols.length === 4) {
      [itemName, wasRaw, nowRaw, expiryRaw] = cols;
    } else if (cols.length >= 5) {
      [itemName, productCode, wasRaw, nowRaw, expiryRaw] = cols;
    } else {
      errors.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: 'Expected 3 to 5 columns (WAS, NOW, Expiry or Item, Code, WAS, NOW, Expiry)',
      });
      return;
    }

    const wasNum = parsePriceValue(wasRaw);
    const nowNum = parsePriceValue(nowRaw);
    const normalizedDate = normalizeDateInput(expiryRaw);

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
    if (!normalizedDate) {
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
      expiryDate: normalizedDate,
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
