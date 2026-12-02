import type {
  A4Page,
  OfferLabelEntry,
  PrintScope,
  PrintSummary,
  RackLabelEntry,
} from '../types/labels';

/**
 * Exact A4 physical sheet specifications (Portrait):
 * - Sheet: 210mm x 297mm
 * - Safe printable margins: 10mm all sides -> Printable area: 190mm x 277mm
 *
 * Offer Price Labels:
 * - Physical size: 2in x 3in (50.8mm x 76.2mm)
 * - Gap: 4mm -> 3 cols (160.4mm <= 190mm) x 3 rows (236.6mm <= 277mm) = 9 labels/sheet
 *
 * Rack Price Labels:
 * - Physical size: 1in x 0.5in (25.4mm x 12.7mm)
 * - Gap: 2mm -> 7 cols (189.8mm <= 190mm) x 18 rows (262.6mm <= 277mm) = 126 labels/sheet
 */
export const A4_SPEC = {
  pageWidthMm: 210,
  pageHeightMm: 297,
  marginMm: 10,
  offer: {
    widthIn: 2,
    heightIn: 3,
    gapMm: 4,
    columns: 3,
    rows: 3,
    perPage: 9,
  },
  rack: {
    widthIn: 1,
    heightIn: 0.5,
    gapMm: 2,
    columns: 7,
    rows: 18,
    perPage: 126,
  },
} as const;

export function chunkArray<T>(items: readonly T[], size: number): T[][] {
  if (size <= 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Arranges offer and/or rack labels into sequential A4 pages without stretching or mixing label grids.
 */
export function buildA4Pages(
  offers: readonly OfferLabelEntry[],
  racks: readonly RackLabelEntry[],
  scope: PrintScope
): A4Page[] {
  const pages: A4Page[] = [];
  let pageNumber = 1;

  if (scope === 'all' || scope === 'offer') {
    const offerChunks = chunkArray(offers, A4_SPEC.offer.perPage);
    for (const chunk of offerChunks) {
      pages.push({
        pageNumber: pageNumber++,
        type: 'offer',
        items: chunk,
      });
    }
  }

  if (scope === 'all' || scope === 'rack') {
    const rackChunks = chunkArray(racks, A4_SPEC.rack.perPage);
    for (const chunk of rackChunks) {
      pages.push({
        pageNumber: pageNumber++,
        type: 'rack',
        items: chunk,
      });
    }
  }

  return pages;
}

export function calculatePrintSummary(
  offers: readonly OfferLabelEntry[],
  racks: readonly RackLabelEntry[],
  scope: PrintScope
): PrintSummary {
  const includeOffers = scope === 'all' || scope === 'offer';
  const includeRacks = scope === 'all' || scope === 'rack';

  const offerCount = includeOffers ? offers.length : 0;
  const rackCount = includeRacks ? racks.length : 0;
  const offerPagesCount =
    offerCount > 0 ? Math.ceil(offerCount / A4_SPEC.offer.perPage) : 0;
  const rackPagesCount =
    rackCount > 0 ? Math.ceil(rackCount / A4_SPEC.rack.perPage) : 0;

  return {
    offerCount,
    rackCount,
    totalLabels: offerCount + rackCount,
    offerPagesCount,
    rackPagesCount,
    totalPages: offerPagesCount + rackPagesCount,
  };
}
