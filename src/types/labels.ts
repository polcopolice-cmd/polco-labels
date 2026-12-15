export type LabelSection =
  | 'offer'
  | 'rack'
  | 'newArrival'
  | 'discountRack'
  | 'box';

export type PrintScope = 'all' | 'offer' | 'rack' | 'newArrival' | 'discountRack';

export type DiscountRackSize = '2x3' | '3x2';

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

export interface DiscountRackLabelEntry {
  id: string;
  itemName: string;
  productCode: string;
  wasPrice: string;
  discountPercent: string; // Optional 0-100
  nowPrice: string;
  autoCalculate: boolean;
}

export interface LabelSettings {
  showCurrencySymbol: boolean;
  showCutGuides: boolean;
  showReferenceOnOfferLabel: boolean;
  discountRackSize?: DiscountRackSize;
}

export interface LabelTemplate {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  newArrivals: NewArrivalLabelEntry[];
  discountRacks?: DiscountRackLabelEntry[];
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

export interface DiscountRackValidationErrors {
  wasPrice?: string;
  discountPercent?: string;
  nowPrice?: string;
}

export interface A4Page {
  pageNumber: number;
  type: 'offer' | 'rack' | 'newArrival' | 'discountRack';
  items:
    | OfferLabelEntry[]
    | RackLabelEntry[]
    | NewArrivalLabelEntry[]
    | DiscountRackLabelEntry[];
}

export interface PrintSummary {
  offerCount: number;
  rackCount: number;
  newArrivalCount: number;
  discountRackCount: number;
  totalLabels: number;
  offerPagesCount: number;
  rackPagesCount: number;
  newArrivalPagesCount: number;
  discountRackPagesCount: number;
  totalPages: number;
}
