import type {
  A4Page,
  NewArrivalLabelEntry,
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
 * - Physical size: 1.5in x 1in (38.1mm x 25.4mm)
 * - Gap: 2mm -> 4 cols (158.4mm <= 190mm) x 10 rows (272mm <= 277mm) = 40 labels/sheet
 *
 * New Arrival Labels:
 * - Physical size: 2in x 2in (50.8mm x 50.8mm)
 * - Gap: 4mm -> 3 cols (160.4mm <= 190mm) x 5 rows (270mm <= 277mm) = 15 labels/sheet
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
    widthIn: 1.5,
    heightIn: 1,
    gapMm: 2,
    columns: 4,
    rows: 10,
    perPage: 40,
  },
  newArrival: {
    widthIn: 2,
    heightIn: 2,
    gapMm: 4,
    columns: 3,
    rows: 5,
    perPage: 15,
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
 * Arranges offer, rack, and/or new arrival labels into sequential A4 pages without stretching or mixing label grids.
 */
export function buildA4Pages(
  offers: readonly OfferLabelEntry[],
  racks: readonly RackLabelEntry[],
  scope: PrintScope,
  newArrivals: readonly NewArrivalLabelEntry[] = []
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

  if (scope === 'all' || scope === 'newArrival') {
    const arrivalChunks = chunkArray(newArrivals, A4_SPEC.newArrival.perPage);
    for (const chunk of arrivalChunks) {
      pages.push({
        pageNumber: pageNumber++,
        type: 'newArrival',
        items: chunk,
      });
    }
  }

  return pages;
}

export function calculatePrintSummary(
  offers: readonly OfferLabelEntry[],
  racks: readonly RackLabelEntry[],
  scope: PrintScope,
  newArrivals: readonly NewArrivalLabelEntry[] = []
): PrintSummary {
  const includeOffers = scope === 'all' || scope === 'offer';
  const includeRacks = scope === 'all' || scope === 'rack';
  const includeNewArrivals = scope === 'all' || scope === 'newArrival';

  const offerCount = includeOffers ? offers.length : 0;
  const rackCount = includeRacks ? racks.length : 0;
  const newArrivalCount = includeNewArrivals ? newArrivals.length : 0;

  const offerPagesCount =
    offerCount > 0 ? Math.ceil(offerCount / A4_SPEC.offer.perPage) : 0;
  const rackPagesCount =
    rackCount > 0 ? Math.ceil(rackCount / A4_SPEC.rack.perPage) : 0;
  const newArrivalPagesCount =
    newArrivalCount > 0
      ? Math.ceil(newArrivalCount / A4_SPEC.newArrival.perPage)
      : 0;

  return {
    offerCount,
    rackCount,
    newArrivalCount,
    totalLabels: offerCount + rackCount + newArrivalCount,
    offerPagesCount,
    rackPagesCount,
    newArrivalPagesCount,
    totalPages: offerPagesCount + rackPagesCount + newArrivalPagesCount,
  };
}
