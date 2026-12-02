import type {
  LabelSettings,
  OfferLabelEntry,
  RackLabelEntry,
} from '../types/labels';

const STORAGE_KEY = 'polco_price_label_generator_v1';

export interface StoredWorkspaceState {
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  settings: LabelSettings;
  initialized: boolean;
}

export const DEFAULT_SETTINGS: LabelSettings = {
  showCurrencySymbol: true,
  showCutGuides: true,
  showReferenceOnOfferLabel: false,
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

export function loadWorkspaceState(): StoredWorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        offers: [],
        racks: [],
        settings: DEFAULT_SETTINGS,
        initialized: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredWorkspaceState>;
    const isUserCreatedOffer = (o: OfferLabelEntry) =>
      typeof o?.id === 'string' && /^offer-\d{13}-/.test(o.id);
    const isUserCreatedRack = (r: RackLabelEntry) =>
      typeof r?.id === 'string' && /^rack-\d{13}-/.test(r.id);

    const offers = Array.isArray(parsed.offers)
      ? parsed.offers.filter(isUserCreatedOffer)
      : [];
    const racks = Array.isArray(parsed.racks)
      ? parsed.racks.filter(isUserCreatedRack)
      : [];

    return {
      offers,
      racks,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      initialized: true,
    };
  } catch {
    return {
      offers: [],
      racks: [],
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
      settings: DEFAULT_SETTINGS,
      initialized: true,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyState));
  } catch {
    // Ignore storage errors
  }
}
