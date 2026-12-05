export type LabelSection = 'offer' | 'rack' | 'newArrival';

export type PrintScope = 'all' | 'offer' | 'rack' | 'newArrival';

export interface OfferLabelEntry {
  id: string;
  itemName: string;
  productCode: string;
  wasPrice: string;
  nowPrice: string;
  expiryDate: string; // Optional YYYY-MM-DD
}

export interface RackLabelEntry {
  id: string;
  itemName: string;
  productCode: string;
  rackPrice: string;
}

export interface NewArrivalLabelEntry {
  id: string;
  itemName: string;
  productCode: string;
  price: string;
}

export interface LabelSettings {
  showCurrencySymbol: boolean;
  showCutGuides: boolean;
  showReferenceOnOfferLabel: boolean;
}

export interface LabelTemplate {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  newArrivals: NewArrivalLabelEntry[];
  settings: LabelSettings;
}

export interface OfferValidationErrors {
  wasPrice?: string;
  nowPrice?: string;
  expiryDate?: string;
}

export interface RackValidationErrors {
  rackPrice?: string;
}

export interface NewArrivalValidationErrors {
  price?: string;
}

export interface A4Page {
  pageNumber: number;
  type: 'offer' | 'rack' | 'newArrival';
  items: OfferLabelEntry[] | RackLabelEntry[] | NewArrivalLabelEntry[];
}

export interface PrintSummary {
  offerCount: number;
  rackCount: number;
  newArrivalCount: number;
  totalLabels: number;
  offerPagesCount: number;
  rackPagesCount: number;
  newArrivalPagesCount: number;
  totalPages: number;
}
