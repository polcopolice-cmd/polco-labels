import type {
  DiscountRackLabelEntry,
  LabelSettings,
  LabelTemplate,
  NewArrivalLabelEntry,
  OfferLabelEntry,
  RackLabelEntry,
} from '../types/labels';
import { DEFAULT_SETTINGS } from './storage';

const TEMPLATES_STORAGE_KEY = 'polco_label_templates_v1';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function cloneOffer(entry: OfferLabelEntry, idx: number, freshId: boolean): OfferLabelEntry {
  return {
    id: freshId
      ? `offer-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`
      : entry.id,
    itemName: String(entry.itemName ?? ''),
    productCode: String(entry.productCode ?? ''),
    wasPrice: String(entry.wasPrice ?? ''),
    nowPrice: String(entry.nowPrice ?? ''),
    expiryDate: String(entry.expiryDate ?? ''),
  };
}

function cloneRack(entry: RackLabelEntry, idx: number, freshId: boolean): RackLabelEntry {
  return {
    id: freshId
      ? `rack-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`
      : entry.id,
    itemName: String(entry.itemName ?? ''),
    productCode: String(entry.productCode ?? ''),
    rackPrice: String(entry.rackPrice ?? ''),
  };
}

function cloneNewArrival(
  entry: NewArrivalLabelEntry,
  idx: number,
  freshId: boolean
): NewArrivalLabelEntry {
  return {
    id: freshId
      ? `arrival-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`
      : entry.id,
    itemName: String(entry.itemName ?? ''),
    productCode: String(entry.productCode ?? ''),
    price: String(entry.price ?? ''),
  };
}

function cloneDiscountRack(
  entry: DiscountRackLabelEntry,
  idx: number,
  freshId: boolean
): DiscountRackLabelEntry {
  return {
    id: freshId
      ? `discount-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`
      : entry.id,
    itemName: String(entry.itemName ?? ''),
    productCode: String(entry.productCode ?? ''),
    wasPrice: String(entry.wasPrice ?? ''),
    discountPercent: String(entry.discountPercent ?? ''),
    nowPrice: String(entry.nowPrice ?? ''),
    autoCalculate:
      typeof entry.autoCalculate === 'boolean' ? entry.autoCalculate : true,
  };
}

export function loadSavedTemplates(storage?: StorageLike | null): LabelTemplate[] {
  const store = storage === undefined ? getBrowserStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LabelTemplate =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          item.name.trim().length > 0
      )
      .map((item) => ({
        id: item.id,
        name: item.name.trim(),
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        offers: Array.isArray(item.offers)
          ? item.offers.map((o, i) => cloneOffer(o, i, false))
          : [],
        racks: Array.isArray(item.racks)
          ? item.racks.map((r, i) => cloneRack(r, i, false))
          : [],
        newArrivals: Array.isArray(item.newArrivals)
          ? item.newArrivals.map((a, i) => cloneNewArrival(a, i, false))
          : [],
        discountRacks: Array.isArray(item.discountRacks)
          ? item.discountRacks.map((d, i) => cloneDiscountRack(d, i, false))
          : [],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(item.settings ?? {}),
          discountRackSize:
            item.settings?.discountRackSize === '3x2' ? '3x2' : '2x3',
        },
      }));
  } catch {
    return [];
  }
}

export function persistSavedTemplates(
  templates: readonly LabelTemplate[],
  storage?: StorageLike | null
): void {
  const store = storage === undefined ? getBrowserStorage() : storage;
  if (!store) return;
  try {
    store.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveTemplateToList(
  existing: readonly LabelTemplate[],
  rawName: string,
  payload: {
    offers: readonly OfferLabelEntry[];
    racks: readonly RackLabelEntry[];
    newArrivals?: readonly NewArrivalLabelEntry[];
    discountRacks?: readonly DiscountRackLabelEntry[];
    settings: LabelSettings;
  }
): { templates: LabelTemplate[]; saved: LabelTemplate; replaced: boolean } {
  const name = rawName.trim();
  if (!name) {
    throw new Error('Template name is required');
  }
  const nowIso = new Date().toISOString();
  const normalizedTarget = name.toLowerCase();
  const matchIndex = existing.findIndex(
    (item) => item.name.trim().toLowerCase() === normalizedTarget
  );

  const clonedOffers = payload.offers.map((o, i) => cloneOffer(o, i, false));
  const clonedRacks = payload.racks.map((r, i) => cloneRack(r, i, false));
  const clonedNewArrivals = (payload.newArrivals ?? []).map((a, i) =>
    cloneNewArrival(a, i, false)
  );
  const clonedDiscountRacks = (payload.discountRacks ?? []).map((d, i) =>
    cloneDiscountRack(d, i, false)
  );
  const clonedSettings: LabelSettings = { ...payload.settings };

  if (matchIndex !== -1) {
    const prev = existing[matchIndex];
    const updated: LabelTemplate = {
      ...prev,
      name,
      updatedAt: nowIso,
      offers: clonedOffers,
      racks: clonedRacks,
      newArrivals: clonedNewArrivals,
      discountRacks: clonedDiscountRacks,
      settings: clonedSettings,
    };
    const rest = existing.filter((_, idx) => idx !== matchIndex);
    return {
      templates: [updated, ...rest],
      saved: updated,
      replaced: true,
    };
  }

  const created: LabelTemplate = {
    id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    createdAt: nowIso,
    updatedAt: nowIso,
    offers: clonedOffers,
    racks: clonedRacks,
    newArrivals: clonedNewArrivals,
    discountRacks: clonedDiscountRacks,
    settings: clonedSettings,
  };

  return {
    templates: [created, ...existing],
    saved: created,
    replaced: false,
  };
}

export function cloneTemplateWorkspace(template: LabelTemplate): {
  offers: OfferLabelEntry[];
  racks: RackLabelEntry[];
  newArrivals: NewArrivalLabelEntry[];
  discountRacks: DiscountRackLabelEntry[];
  settings: LabelSettings;
} {
  return {
    offers: template.offers.map((o, i) => cloneOffer(o, i, true)),
    racks: template.racks.map((r, i) => cloneRack(r, i, true)),
    newArrivals: (template.newArrivals ?? []).map((a, i) =>
      cloneNewArrival(a, i, true)
    ),
    discountRacks: (template.discountRacks ?? []).map((d, i) =>
      cloneDiscountRack(d, i, true)
    ),
    settings: {
      ...DEFAULT_SETTINGS,
      ...template.settings,
      discountRackSize:
        template.settings?.discountRackSize === '3x2' ? '3x2' : '2x3',
    },
  };
}

export function deleteTemplateFromList(
  existing: readonly LabelTemplate[],
  templateId: string
): LabelTemplate[] {
  return existing.filter((item) => item.id !== templateId);
}
