import type {
  DiscountRackLabelEntry,
  LabelSettings,
  NewArrivalLabelEntry,
  OfferLabelEntry,
  RackLabelEntry,
} from '../types/labels';
import { calculateDiscountedPrice } from './formatting';

const STORAGE_KEY = 'polco_price_label_generator_v1';

export interface StoredWorkspaceState {
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  newArrivals: NewArrivalLabelEntry[];
  discountRacks: DiscountRackLabelEntry[];
  settings: LabelSettings;
  initialized: boolean;
}

export const DEFAULT_SETTINGS: LabelSettings = {
  showCurrencySymbol: true,
  showCutGuides: true,
  showReferenceOnOfferLabel: false,
  discountRackSize: '2x3',
};

export function createEmptyOfferEntry(): OfferLabelEntry {
  return {
    id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemName: '',
    productCode: '',
    wasPrice: '',
    nowPrice: '',
    expiryDate: '',
  };
}

export function createEmptyRackEntry(): RackLabelEntry {
  return {
    id: `rack-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemName: '',
    productCode: '',
    rackPrice: '',
  };
}

export function createEmptyNewArrivalEntry(): NewArrivalLabelEntry {
  return {
    id: `arrival-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemName: '',
    productCode: '',
    price: '',
  };
}

export function createEmptyDiscountRackEntry(): DiscountRackLabelEntry {
  return {
    id: `discount-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemName: '',
    productCode: '',
    wasPrice: '',
    discountPercent: '',
    nowPrice: '',
    autoCalculate: true,
  };
}

export function loadWorkspaceState(): StoredWorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        offers: [],
        racks: [],
        newArrivals: [],
        discountRacks: [],
        settings: DEFAULT_SETTINGS,
        initialized: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredWorkspaceState>;
    const isUserCreatedOffer = (o: OfferLabelEntry) =>
      typeof o?.id === 'string' && /^offer-\d{13}-/.test(o.id);
    const isUserCreatedRack = (r: RackLabelEntry) =>
      typeof r?.id === 'string' && /^rack-\d{13}-/.test(r.id);
    const isUserCreatedNewArrival = (a: NewArrivalLabelEntry) =>
      typeof a?.id === 'string' && /^arrival-\d{13}-/.test(a.id);
    const isUserCreatedDiscountRack = (d: DiscountRackLabelEntry) =>
      typeof d?.id === 'string' && /^discount-\d{13}-/.test(d.id);

    const offers = Array.isArray(parsed.offers)
      ? parsed.offers.filter(isUserCreatedOffer)
      : [];
    const racks = Array.isArray(parsed.racks)
      ? parsed.racks.filter(isUserCreatedRack)
      : [];
    const newArrivals = Array.isArray(parsed.newArrivals)
      ? parsed.newArrivals.filter(isUserCreatedNewArrival)
      : [];
    const discountRacks = Array.isArray(parsed.discountRacks)
      ? parsed.discountRacks.filter(isUserCreatedDiscountRack).map((d) => {
          const wasPrice = String(d.wasPrice ?? '');
          const discountPercent = String(d.discountPercent ?? '');
          const autoCalculate =
            typeof d.autoCalculate === 'boolean' ? d.autoCalculate : true;
          const storedNowPrice = String(d.nowPrice ?? '');
          const resolvedAutoNow = autoCalculate
            ? calculateDiscountedPrice(wasPrice, discountPercent)
            : null;
          return {
            id: d.id,
            itemName: String(d.itemName ?? ''),
            productCode: String(d.productCode ?? ''),
            wasPrice,
            discountPercent,
            nowPrice: resolvedAutoNow ?? storedNowPrice,
            autoCalculate,
          };
        })
      : [];

    return {
      offers,
      racks,
      newArrivals,
      discountRacks,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        discountRackSize:
          parsed.settings?.discountRackSize === '3x2' ? '3x2' : '2x3',
      },
      initialized: true,
    };
  } catch {
    return {
      offers: [],
      racks: [],
      newArrivals: [],
      discountRacks: [],
      settings: DEFAULT_SETTINGS,
      initialized: true,
    };
  }
}

export function saveWorkspaceState(state: StoredWorkspaceState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function clearWorkspaceStorage(): void {
  try {
    const emptyState: StoredWorkspaceState = {
      offers: [],
      racks: [],
      newArrivals: [],
      discountRacks: [],
      settings: DEFAULT_SETTINGS,
      initialized: true,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyState));
  } catch {
    // Ignore storage errors
  }
}
