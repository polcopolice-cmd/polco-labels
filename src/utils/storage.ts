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

export function createSeedOffers(): OfferLabelEntry[] {
  return [
    {
      id: 'offer-seed-1',
      itemName: 'Basmati Rice 5kg Pack',
      productCode: 'PLC-1042',
      wasPrice: '185.00',
      nowPrice: '149.00',
      expiryDate: '2026-12-31',
    },
    {
      id: 'offer-seed-2',
      itemName: 'Olive Oil Extra Virgin 1L',
      productCode: 'PLC-2089',
      wasPrice: '240.00',
      nowPrice: '195.50',
      expiryDate: '2026-12-25',
    },
  ];
}

export function createSeedRacks(): RackLabelEntry[] {
  return [
    {
      id: 'rack-seed-1',
      itemName: 'Ceylon Tea Bags 100s',
      productCode: 'PLC-3101',
      rackPrice: '48.00',
    },
    {
      id: 'rack-seed-2',
      itemName: 'Condensed Milk 390g',
      productCode: 'PLC-3104',
      rackPrice: '26.50',
    },
    {
      id: 'rack-seed-3',
      itemName: 'Mineral Water 1.5L',
      productCode: 'PLC-3110',
      rackPrice: '12.00',
    },
    {
      id: 'rack-seed-4',
      itemName: 'Dishwashing Liquid 750ml',
      productCode: 'PLC-4022',
      rackPrice: '65.00',
    },
  ];
}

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
        offers: createSeedOffers(),
        racks: createSeedRacks(),
        settings: DEFAULT_SETTINGS,
        initialized: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredWorkspaceState>;
    return {
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      racks: Array.isArray(parsed.racks) ? parsed.racks : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      initialized: true,
    };
  } catch {
    return {
      offers: createSeedOffers(),
      racks: createSeedRacks(),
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
