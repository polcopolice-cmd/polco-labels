export type LabelSection = 'offer' | 'rack';

export type PrintScope = 'all' | 'offer' | 'rack';

export interface OfferLabelEntry {
  id: string;
  itemName: string;
  productCode: string;
  wasPrice: string;
  nowPrice: string;
  expiryDate: string; // YYYY-MM-DD
}

export interface RackLabelEntry {
  id: string;
  itemName: string;
  productCode: string;
  rackPrice: string;
}

export interface LabelSettings {
  showCurrencySymbol: boolean;
  showCutGuides: boolean;
  showReferenceOnOfferLabel: boolean;
}

export interface OfferValidationErrors {
  wasPrice?: string;
  nowPrice?: string;
  expiryDate?: string;
}

export interface RackValidationErrors {
  rackPrice?: string;
}

export interface A4Page {
  pageNumber: number;
  type: 'offer' | 'rack';
  items: OfferLabelEntry[] | RackLabelEntry[];
}

export interface PrintSummary {
  offerCount: number;
  rackCount: number;
  totalLabels: number;
  offerPagesCount: number;
  rackPagesCount: number;
  totalPages: number;
}
