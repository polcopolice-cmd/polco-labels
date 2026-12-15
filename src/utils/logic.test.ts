import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatExpiryDate,
  formatMvrPrice,
  getRackLabelTypography,
  isOfferEntryValid,
  isRackEntryValid,
  parsePriceValue,
  validateOfferEntry,
  validateRackEntry,
} from './formatting';
import {
  A4_SPEC,
  buildA4Pages,
  calculatePrintSummary,
  getDiscountRackA4Spec,
} from './pagination';
import type { OfferLabelEntry, RackLabelEntry } from '../types/labels';

test('parsePriceValue handles valid decimals and rejects empty/non-positive', () => {
  assert.equal(parsePriceValue('145.50'), 145.5);
  assert.equal(parsePriceValue('25'), 25);
  assert.equal(parsePriceValue('0'), null);
  assert.equal(parsePriceValue('-10'), null);
  assert.equal(parsePriceValue(''), null);
  assert.equal(parsePriceValue('abc'), null);
});

test('formatMvrPrice formats with and without MVR symbol', () => {
  assert.equal(formatMvrPrice('145.5', true), 'MVR 145.50');
  assert.equal(formatMvrPrice('1250', true), 'MVR 1,250.00');
  assert.equal(formatMvrPrice('145.5', false), '145.50');
});

test('formatExpiryDate converts YYYY-MM-DD to DD/MM/YYYY', () => {
  assert.equal(formatExpiryDate('2026-12-31'), '31/12/2026');
  assert.equal(formatExpiryDate('2026-01-05'), '05/01/2026');
  assert.equal(formatExpiryDate(''), '--/--/----');
});

test('validateOfferEntry requires WAS and NOW while item name, code, and expiry remain optional', () => {
  const validOfferWithExpiry: OfferLabelEntry = {
    id: 'o1',
    itemName: '',
    productCode: '',
    wasPrice: '199.00',
    nowPrice: '149.00',
    expiryDate: '2026-12-31',
  };
  assert.equal(isOfferEntryValid(validOfferWithExpiry), true);

  const validOfferNoExpiry: OfferLabelEntry = {
    id: 'o1b',
    itemName: 'Rice',
    productCode: '',
    wasPrice: '199.00',
    nowPrice: '149.00',
    expiryDate: '',
  };
  assert.equal(isOfferEntryValid(validOfferNoExpiry), true);

  const invalidOffer: OfferLabelEntry = {
    id: 'o2',
    itemName: 'Rice',
    productCode: 'R1',
    wasPrice: '',
    nowPrice: '0',
    expiryDate: 'bad-date',
  };
  const errors = validateOfferEntry(invalidOffer);
  assert.ok(errors.wasPrice);
  assert.ok(errors.nowPrice);
  assert.ok(errors.expiryDate);
  assert.equal(isOfferEntryValid(invalidOffer), false);
});

test('validateRackEntry requires Rack Price while item name/code remain optional', () => {
  const validRack: RackLabelEntry = {
    id: 'r1',
    itemName: '',
    productCode: '',
    rackPrice: '24.75',
  };
  assert.equal(isRackEntryValid(validRack), true);

  const invalidRack: RackLabelEntry = {
    id: 'r2',
    itemName: 'Tea',
    productCode: 'T1',
    rackPrice: '',
  };
  const errors = validateRackEntry(invalidRack);
  assert.ok(errors.rackPrice);
  assert.equal(isRackEntryValid(invalidRack), false);
});

test('A4 pagination fits 9 offer labels per page and 40 rack labels per page', () => {
  assert.equal(A4_SPEC.offer.perPage, 9);
  assert.equal(A4_SPEC.rack.perPage, 40);

  const offers10: OfferLabelEntry[] = Array.from({ length: 10 }, (_, i) => ({
    id: `o-${i}`,
    itemName: '',
    productCode: '',
    wasPrice: `${100 + i}.00`,
    nowPrice: `${80 + i}.00`,
    expiryDate: '2026-12-31',
  }));

  const racks41: RackLabelEntry[] = Array.from({ length: 41 }, (_, i) => ({
    id: `r-${i}`,
    itemName: '',
    productCode: '',
    rackPrice: `${10 + i}.00`,
  }));

  const allPages = buildA4Pages(offers10, racks41, 'all');
  assert.equal(allPages.length, 4);
  assert.equal(allPages[0].type, 'offer');
  assert.equal(allPages[0].items.length, 9);
  assert.equal(allPages[1].type, 'offer');
  assert.equal(allPages[1].items.length, 1);
  assert.equal(allPages[2].type, 'rack');
  assert.equal(allPages[2].items.length, 40);
  assert.equal(allPages[3].type, 'rack');
  assert.equal(allPages[3].items.length, 1);

  const offerSummary = calculatePrintSummary(offers10, racks41, 'offer');
  assert.equal(offerSummary.totalLabels, 10);
  assert.equal(offerSummary.totalPages, 2);

  const rackSummary = calculatePrintSummary(offers10, racks41, 'rack');
  assert.equal(rackSummary.totalLabels, 41);
  assert.equal(rackSummary.totalPages, 2);
});

import {
  createDuplicatedOffer,
  createDuplicatedRack,
  normalizeDateInput,
  parseBulkOfferText,
  parseBulkRackText,
} from './bulkImport';

test('normalizeDateInput supports YYYY-MM-DD and DD/MM/YYYY', () => {
  assert.equal(normalizeDateInput('2026-12-31'), '2026-12-31');
  assert.equal(normalizeDateInput('31/12/2026'), '2026-12-31');
  assert.equal(normalizeDateInput('5/1/2026'), '2026-01-05');
  assert.equal(normalizeDateInput('invalid'), null);
});

test('parseBulkOfferText parses 3, 4, and 5 column offer rows and reports invalid rows', () => {
  const input = [
    '185.00, 149.00, 31/12/2026',
    'Sugar 1kg, 25, 19.50, 2026-11-30',
    'Tuna Can, PLC-505, 35.00, 28.50, 15/12/2026',
    'Bad Row, 0, 10, 2026-12-31',
  ].join('\n');

  const result = parseBulkOfferText(input);
  assert.equal(result.entries.length, 3);
  assert.equal(result.errors.length, 1);

  assert.equal(result.entries[0].wasPrice, '185.00');
  assert.equal(result.entries[0].nowPrice, '149.00');
  assert.equal(result.entries[0].expiryDate, '2026-12-31');

  assert.equal(result.entries[1].itemName, 'Sugar 1kg');
  assert.equal(result.entries[2].productCode, 'PLC-505');
});

test('parseBulkRackText parses 1, 2, and 3 column rack rows', () => {
  const input = [
    '48.00',
    'Condensed Milk, 26.50',
    'Mineral Water, PLC-3110, 12',
    'Invalid, abc',
  ].join('\n');

  const result = parseBulkRackText(input);
  assert.equal(result.entries.length, 3);
  assert.equal(result.errors.length, 1);
  assert.equal(result.entries[0].rackPrice, '48.00');
  assert.equal(result.entries[1].itemName, 'Condensed Milk');
  assert.equal(result.entries[2].productCode, 'PLC-3110');
  assert.equal(result.entries[2].rackPrice, '12.00');
});

test('duplicated entries receive new IDs and remain independent copies', () => {
  const origOffer: OfferLabelEntry = {
    id: 'o-orig',
    itemName: 'Rice',
    productCode: 'R1',
    wasPrice: '100.00',
    nowPrice: '80.00',
    expiryDate: '2026-12-31',
  };
  const copyOffer = createDuplicatedOffer(origOffer);
  assert.notEqual(copyOffer.id, origOffer.id);
  copyOffer.nowPrice = '75.00';
  assert.equal(origOffer.nowPrice, '80.00');

  const origRack: RackLabelEntry = {
    id: 'r-orig',
    itemName: 'Tea',
    productCode: 'T1',
    rackPrice: '45.00',
  };
  const copyRack = createDuplicatedRack(origRack);
  assert.notEqual(copyRack.id, origRack.id);
  copyRack.rackPrice = '50.00';
  assert.equal(origRack.rackPrice, '45.00');
});

test('getRackLabelTypography scales item name and price cleanly for 1.5in x 1in large rack labels', () => {
  const blankName = getRackLabelTypography('   ', 'MVR 48.00');
  assert.equal(blankName.hasItemName, false);
  assert.equal(blankName.itemNameClass, '');
  assert.equal(blankName.priceClass, 'text-[15.5pt]');

  const shortBlankName = getRackLabelTypography('', '48.00');
  assert.equal(shortBlankName.priceClass, 'text-[22pt]');

  const shortName = getRackLabelTypography('Tea Bags', 'MVR 48.00');
  assert.equal(shortName.hasItemName, true);
  assert.match(shortName.itemNameClass, /11pt/);
  assert.equal(shortName.priceClass, 'text-[14.5pt]');

  const longName = getRackLabelTypography(
    'Organic Extra Virgin Cold Pressed Coconut Oil 500ml',
    'MVR 195.50'
  );
  assert.equal(longName.hasItemName, true);
  assert.match(longName.itemNameClass, /6\.8pt/);
  assert.equal(longName.priceClass, 'text-[14.5pt]');
});

import {
  cloneTemplateWorkspace,
  deleteTemplateFromList,
  loadSavedTemplates,
  persistSavedTemplates,
  saveTemplateToList,
} from './templates';
import {
  getNextOfferTarget,
  getNextRackTarget,
  shouldNavigateHorizontally,
} from './keyboardNav';

test('parseBulkOfferText supports optional expiry date in 2, 3, and 4 column formats', () => {
  const input = [
    '99.00, 79.00',
    'Green Tea, 45.00, 32.00',
    'Instant Coffee, IC-12, 120.00, 95.00',
  ].join('\n');

  const result = parseBulkOfferText(input);
  assert.equal(result.errors.length, 0);
  assert.equal(result.entries.length, 3);
  assert.equal(result.entries[0].wasPrice, '99.00');
  assert.equal(result.entries[0].expiryDate, '');
  assert.equal(result.entries[1].itemName, 'Green Tea');
  assert.equal(result.entries[1].expiryDate, '');
  assert.equal(result.entries[2].productCode, 'IC-12');
  assert.equal(result.entries[2].nowPrice, '95.00');
});

test('Label Templates save, update by name, persist to storage, clone with fresh IDs, and delete', () => {
  const storeMap = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => storeMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      storeMap.set(k, v);
    },
  };

  const offer: OfferLabelEntry = {
    id: 'offer-1700000000000-1',
    itemName: 'Offer Tea',
    productCode: 'T10',
    wasPrice: '55.00',
    nowPrice: '42.00',
    expiryDate: '',
  };
  const rack: RackLabelEntry = {
    id: 'rack-1700000000000-1',
    itemName: 'Rack Coffee',
    productCode: 'C20',
    rackPrice: '65.00',
  };
  const settings = {
    showCurrencySymbol: true,
    showCutGuides: false,
    showReferenceOnOfferLabel: false,
  };

  const firstSave = saveTemplateToList([], 'Weekend Promo', {
    offers: [offer],
    racks: [rack],
    settings,
  });
  assert.equal(firstSave.replaced, false);
  assert.equal(firstSave.templates.length, 1);

  persistSavedTemplates(firstSave.templates, mockStorage);
  const loaded = loadSavedTemplates(mockStorage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].name, 'Weekend Promo');

  const cloned = cloneTemplateWorkspace(loaded[0]);
  assert.notEqual(cloned.offers[0].id, offer.id);
  assert.notEqual(cloned.racks[0].id, rack.id);
  assert.match(cloned.offers[0].id, /^offer-\d{13}-/);
  assert.match(cloned.racks[0].id, /^rack-\d{13}-/);
  assert.equal(cloned.settings.showCutGuides, false);

  const updated = saveTemplateToList(loaded, 'weekend promo', {
    offers: [],
    racks: [rack],
    settings,
  });
  assert.equal(updated.replaced, true);
  assert.equal(updated.templates.length, 1);
  assert.equal(updated.templates[0].offers.length, 0);

  const afterDelete = deleteTemplateFromList(updated.templates, updated.saved.id);
  assert.equal(afterDelete.length, 0);
});

test('Arrow-key navigation resolves horizontal boundaries and vertical/cross-card targets cleanly', () => {
  assert.equal(
    shouldNavigateHorizontally(
      { type: 'text', value: 'abc', selectionStart: 0, selectionEnd: 0 },
      'left'
    ),
    true
  );
  assert.equal(
    shouldNavigateHorizontally(
      { type: 'text', value: 'abc', selectionStart: 1, selectionEnd: 1 },
      'left'
    ),
    false
  );
  assert.equal(
    shouldNavigateHorizontally(
      { type: 'text', value: 'abc', selectionStart: 3, selectionEnd: 3 },
      'right'
    ),
    true
  );
  assert.equal(
    shouldNavigateHorizontally(
      { type: 'date', value: '2026-12-31', selectionStart: null, selectionEnd: null },
      'right'
    ),
    false
  );

  assert.deepEqual(getNextOfferTarget(0, 2, 'itemName', 'ArrowDown'), {
    index: 0,
    field: 'wasPrice',
  });
  assert.deepEqual(getNextOfferTarget(0, 2, 'expiryDate', 'ArrowDown'), {
    index: 1,
    field: 'itemName',
  });
  assert.deepEqual(getNextOfferTarget(1, 2, 'productCode', 'ArrowUp'), {
    index: 0,
    field: 'expiryDate',
  });
  assert.deepEqual(getNextOfferTarget(0, 2, 'nowPrice', 'ArrowUp'), {
    index: 0,
    field: 'productCode',
  });

  assert.deepEqual(getNextRackTarget(0, 3, 'rackPrice', 'ArrowDown'), {
    index: 1,
    field: 'rackPrice',
  });
  assert.deepEqual(getNextRackTarget(1, 3, 'itemName', 'ArrowLeft'), {
    index: 0,
    field: 'rackPrice',
  });
  assert.equal(getNextRackTarget(0, 3, 'itemName', 'ArrowUp'), null);
});

import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  loadSavedTheme,
  persistTheme,
} from './theme';

test('Theme persistence defaults to dark mode and remembers light/dark selection', () => {
  const storeMap = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => storeMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      storeMap.set(k, v);
    },
  };

  assert.equal(DEFAULT_THEME, 'dark');
  assert.equal(loadSavedTheme(mockStorage), 'dark');

  persistTheme('light', mockStorage);
  assert.equal(storeMap.get(THEME_STORAGE_KEY), 'light');
  assert.equal(loadSavedTheme(mockStorage), 'light');

  persistTheme('dark', mockStorage);
  assert.equal(loadSavedTheme(mockStorage), 'dark');

  storeMap.set(THEME_STORAGE_KEY, 'invalid-value');
  assert.equal(loadSavedTheme(mockStorage), 'dark');
});

import {
  getNewArrivalTypography,
  isNewArrivalEntryValid,
  validateNewArrivalEntry,
} from './formatting';
import {
  createDuplicatedNewArrival,
  parseBulkNewArrivalText,
} from './bulkImport';
import { getNextNewArrivalTarget } from './keyboardNav';
import type { NewArrivalLabelEntry } from '../types/labels';

test('validateNewArrivalEntry requires price while item name and product code remain optional', () => {
  const validNoName: NewArrivalLabelEntry = {
    id: 'a1',
    itemName: '',
    productCode: '',
    price: '125.00',
  };
  assert.equal(isNewArrivalEntryValid(validNoName), true);

  const invalidZero: NewArrivalLabelEntry = {
    id: 'a2',
    itemName: 'Sneakers',
    productCode: 'SN-01',
    price: '0',
  };
  const errors = validateNewArrivalEntry(invalidZero);
  assert.ok(errors.price);
  assert.equal(isNewArrivalEntryValid(invalidZero), false);
});

test('getNewArrivalTypography scales 2in x 2in square label text cleanly', () => {
  const blank = getNewArrivalTypography('   ', 'MVR 125.00');
  assert.equal(blank.hasItemName, false);
  assert.equal(blank.itemNameClass, '');
  assert.equal(blank.priceClass, 'text-[14pt]');

  const shortItem = getNewArrivalTypography('Cotton Kurta', 'MVR 125.00');
  assert.equal(shortItem.hasItemName, true);
  assert.match(shortItem.itemNameClass, /11pt/);
  assert.equal(shortItem.priceClass, 'text-[13.5pt]');

  const longItem = getNewArrivalTypography(
    'Limited Edition Artisan Leather Crossbody Bag Summer Collection',
    'MVR 1,290.00'
  );
  assert.equal(longItem.hasItemName, true);
  assert.match(longItem.itemNameClass, /7\.5pt/);
  assert.equal(longItem.priceClass, 'text-[11.5pt]');
});

test('A4 pagination fits 15 2in x 2in New Arrival labels per page and combines in all scope', () => {
  assert.equal(A4_SPEC.newArrival.widthIn, 2);
  assert.equal(A4_SPEC.newArrival.heightIn, 2);
  assert.equal(A4_SPEC.newArrival.perPage, 15);

  const arrivals16: NewArrivalLabelEntry[] = Array.from({ length: 16 }, (_, i) => ({
    id: `arrival-${i}`,
    itemName: `New Item ${i + 1}`,
    productCode: `NA-${i + 1}`,
    price: `${50 + i}.00`,
  }));

  const pages = buildA4Pages([], [], 'newArrival', arrivals16);
  assert.equal(pages.length, 2);
  assert.equal(pages[0].type, 'newArrival');
  assert.equal(pages[0].items.length, 15);
  assert.equal(pages[1].type, 'newArrival');
  assert.equal(pages[1].items.length, 1);

  const combinedSummary = calculatePrintSummary([], [], 'all', arrivals16);
  assert.equal(combinedSummary.newArrivalCount, 16);
  assert.equal(combinedSummary.newArrivalPagesCount, 2);
  assert.equal(combinedSummary.totalLabels, 16);
  assert.equal(combinedSummary.totalPages, 2);
});

test('parseBulkNewArrivalText, duplicate, keyboard nav, and templates support New Arrival labels', () => {
  const bulk = parseBulkNewArrivalText(
    ['89.00', 'Summer Hat, 45.50', 'Linen Shirt, LS-9, 199', 'Bad Item, nope'].join('\n')
  );
  assert.equal(bulk.entries.length, 3);
  assert.equal(bulk.errors.length, 1);
  assert.equal(bulk.entries[0].price, '89.00');
  assert.equal(bulk.entries[1].itemName, 'Summer Hat');
  assert.equal(bulk.entries[2].productCode, 'LS-9');
  assert.equal(bulk.entries[2].price, '199.00');

  const copy = createDuplicatedNewArrival(bulk.entries[2]);
  assert.notEqual(copy.id, bulk.entries[2].id);
  assert.match(copy.id, /^arrival-\d{13}-/);

  assert.deepEqual(getNextNewArrivalTarget(0, 2, 'price', 'ArrowRight'), {
    index: 1,
    field: 'itemName',
  });
  assert.deepEqual(getNextNewArrivalTarget(1, 2, 'itemName', 'ArrowUp'), {
    index: 0,
    field: 'itemName',
  });

  const saved = saveTemplateToList([], 'New Season Launch', {
    offers: [],
    racks: [],
    newArrivals: [bulk.entries[2]],
    settings: {
      showCurrencySymbol: true,
      showCutGuides: true,
      showReferenceOnOfferLabel: false,
    },
  });
  const cloned = cloneTemplateWorkspace(saved.saved);
  assert.equal(cloned.newArrivals.length, 1);
  assert.notEqual(cloned.newArrivals[0].id, bulk.entries[2].id);
  assert.equal(cloned.newArrivals[0].itemName, 'Linen Shirt');
});

import {
  calculateDiscountedPrice,
  calculateImpliedDiscountPercent,
  floorDiscountedPrice,
  formatDiscountPercentBadge,
  getDiscountRackTypography,
  isDiscountRackEntryValid,
  parseDiscountPercent,
  parseNonNegativePriceValue,
  resolveDiscountPercentBadge,
  validateDiscountRackEntry,
} from './formatting';
import {
  createDuplicatedDiscountRack,
  parseBulkDiscountRackText,
} from './bulkImport';
import { getNextDiscountRackTarget } from './keyboardNav';
import type { DiscountRackLabelEntry } from '../types/labels';

test('calculateDiscountedPrice floors Auto Mode prices down to MVR 1.00 and preserves whole % badges', () => {
  // All prompt FLOOR examples
  assert.equal(floorDiscountedPrice(110.5), 110);
  assert.equal(floorDiscountedPrice(110.99), 110);
  assert.equal(floorDiscountedPrice(110.25), 110);
  assert.equal(floorDiscountedPrice(99.9), 99);
  assert.equal(floorDiscountedPrice(85), 85);
  assert.equal(floorDiscountedPrice(19.999999999999996), 20); // float drift safety

  assert.equal(calculateDiscountedPrice('100', '20'), '80.00');
  assert.equal(calculateDiscountedPrice('100.00', '20'), '80.00');
  assert.equal(calculateDiscountedPrice('100', '80'), '20.00'); // float drift safety
  assert.equal(calculateDiscountedPrice('49.95', '15'), '42.00'); // 42.4575 -> 42.00
  assert.equal(calculateDiscountedPrice('100', ''), '100.00');
  assert.equal(calculateDiscountedPrice('100', '100'), '0.00');
  assert.equal(calculateDiscountedPrice('100', '0'), '100.00');
  assert.equal(calculateDiscountedPrice('-10', '20'), null);
  assert.equal(calculateDiscountedPrice('100', '-5'), null);
  assert.equal(calculateDiscountedPrice('100', '105'), null);
  assert.equal(calculateDiscountedPrice('', '20'), null);

  // End-to-end discount scenarios matching prompt FLOOR examples
  assert.equal(calculateDiscountedPrice('130', '15'), '110.00'); // 110.50 -> 110.00
  assert.equal(calculateDiscountedPrice('110.99', '0'), '110.00'); // 110.99 -> 110.00
  assert.equal(calculateDiscountedPrice('110.25', '0'), '110.00'); // 110.25 -> 110.00
  assert.equal(calculateDiscountedPrice('111', '10'), '99.00'); // 99.90 -> 99.00
  assert.equal(calculateDiscountedPrice('100', '15'), '85.00'); // 85.00 -> 85.00

  assert.equal(parseDiscountPercent('25.5'), 25.5);
  assert.equal(parseDiscountPercent('20%'), 20);
  assert.equal(parseDiscountPercent('-1'), null);
  assert.equal(parseDiscountPercent('101'), null);
  assert.equal(parseNonNegativePriceValue('0'), 0);
  assert.equal(parseNonNegativePriceValue('-0.5'), null);
  assert.equal(formatDiscountPercentBadge('20'), '20% OFF');
  assert.equal(formatDiscountPercentBadge('20%'), '20% OFF');
  assert.equal(formatDiscountPercentBadge('0'), null);

  // Auto Mode displays exact user-entered %, Manual Mode derives clean whole-number % (no 5.5%)
  assert.equal(calculateImpliedDiscountPercent('140', '130.00'), '7');
  assert.equal(calculateImpliedDiscountPercent('200', '143.50'), '28');
  assert.equal(calculateImpliedDiscountPercent('180', '171.00'), '5');
  assert.equal(calculateImpliedDiscountPercent('100', '100'), '0');
  assert.equal(resolveDiscountPercentBadge('5', '180', '170.00', true), '5% OFF');
  assert.equal(resolveDiscountPercentBadge('10', '140', '130.00', true), '10% OFF');
  assert.equal(resolveDiscountPercentBadge('10', '140', '130.00', false), '7% OFF');
  assert.equal(resolveDiscountPercentBadge('20', '100', '80', true), '20% OFF');
  assert.equal(resolveDiscountPercentBadge('', '100', '75', false), '25% OFF');
  assert.equal(resolveDiscountPercentBadge('', '100', '100', true), null);
  assert.equal(resolveDiscountPercentBadge('20', '', '', true), '20% OFF');
});

test('validateDiscountRackEntry enforces WAS > 0, optional 0-100%, and manual vs auto final price', () => {
  const validAuto: DiscountRackLabelEntry = {
    id: 'd1',
    itemName: '',
    productCode: '',
    wasPrice: '100.00',
    discountPercent: '20',
    nowPrice: '80.00',
    autoCalculate: true,
  };
  assert.equal(isDiscountRackEntryValid(validAuto), true);

  const invalidPct: DiscountRackLabelEntry = {
    ...validAuto,
    discountPercent: '120',
  };
  assert.ok(validateDiscountRackEntry(invalidPct).discountPercent);
  assert.equal(isDiscountRackEntryValid(invalidPct), false);

  const invalidNegWas: DiscountRackLabelEntry = {
    ...validAuto,
    wasPrice: '-50',
  };
  assert.ok(validateDiscountRackEntry(invalidNegWas).wasPrice);
  assert.equal(isDiscountRackEntryValid(invalidNegWas), false);

  const validManual: DiscountRackLabelEntry = {
    id: 'd2',
    itemName: 'Jacket',
    productCode: 'JK-1',
    wasPrice: '200.00',
    discountPercent: '',
    nowPrice: '145.50',
    autoCalculate: false,
  };
  assert.equal(isDiscountRackEntryValid(validManual), true);

  const invalidManualEmpty: DiscountRackLabelEntry = {
    ...validManual,
    nowPrice: '',
  };
  assert.ok(validateDiscountRackEntry(invalidManualEmpty).nowPrice);
  assert.equal(isDiscountRackEntryValid(invalidManualEmpty), false);

  const invalidManualZeroWithout100Pct: DiscountRackLabelEntry = {
    ...validManual,
    nowPrice: '0',
    discountPercent: '50',
  };
  assert.ok(validateDiscountRackEntry(invalidManualZeroWithout100Pct).nowPrice);
});

test('getDiscountRackTypography scales 2in x 3in portrait Discount Rack text cleanly', () => {
  const compact = getDiscountRackTypography('Wireless Mouse', 'MVR 100.00', 'MVR 80.00');
  assert.equal(compact.hasItemName, true);
  assert.match(compact.itemNameClass, /9\.5pt/);
  assert.match(compact.wasPriceClass, /11pt/);
  assert.match(compact.nowPriceClass, /17\.5pt/);

  const shortPrice = getDiscountRackTypography('', '100.00', '80.00');
  assert.equal(shortPrice.hasItemName, false);
  assert.match(shortPrice.nowPriceClass, /21pt/);

  const mediumPriceItem = getDiscountRackTypography(
    'Ultra Wide Curved Gaming Monitor 34 Inch Professional Edition',
    'MVR 12,500.00',
    'MVR 9,999.00'
  );
  assert.equal(mediumPriceItem.hasItemName, true);
  assert.match(mediumPriceItem.itemNameClass, /7\.5pt/);
  assert.match(mediumPriceItem.nowPriceClass, /14pt/);

  const longPriceItem = getDiscountRackTypography(
    'Ultra Wide Curved Gaming Monitor 34 Inch Professional Edition',
    'MVR 124,500.00',
    'MVR 119,999.00'
  );
  assert.match(longPriceItem.wasPriceClass, /8\.5pt/);
  assert.match(longPriceItem.nowPriceClass, /11\.5pt/);
});

test('A4 pagination fits 9 2in x 3in Discount Rack labels per page and summarizes across all scopes', () => {
  assert.equal(A4_SPEC.discountRack.widthIn, 2);
  assert.equal(A4_SPEC.discountRack.heightIn, 3);
  assert.equal(A4_SPEC.discountRack.perPage, 9);

  const discounts10: DiscountRackLabelEntry[] = Array.from({ length: 10 }, (_, i) => ({
    id: `discount-${i}`,
    itemName: `Clearance Item ${i + 1}`,
    productCode: `DC-${i + 1}`,
    wasPrice: '100.00',
    discountPercent: '20',
    nowPrice: '80.00',
    autoCalculate: true,
  }));

  const pages = buildA4Pages([], [], 'discountRack', [], discounts10);
  assert.equal(pages.length, 2);
  assert.equal(pages[0].type, 'discountRack');
  assert.equal(pages[0].items.length, 9);
  assert.equal(pages[1].type, 'discountRack');
  assert.equal(pages[1].items.length, 1);

  const summary = calculatePrintSummary([], [], 'all', [], discounts10);
  assert.equal(summary.discountRackCount, 10);
  assert.equal(summary.discountRackPagesCount, 2);
  assert.equal(summary.totalLabels, 10);
  assert.equal(summary.totalPages, 2);
});

test('parseBulkDiscountRackText, duplicate, keyboard nav, and templates support Discount Rack labels', () => {
  const bulk = parseBulkDiscountRackText(
    [
      '100, 20%',
      'Wireless Mouse, 150, 25',
      'Bluetooth Speaker, BS-09, 400, 30%',
      'Bad Pct, 100, 150%',
      'Bad Price, -20, 10',
    ].join('\n')
  );
  assert.equal(bulk.entries.length, 3);
  assert.equal(bulk.errors.length, 2);
  assert.equal(bulk.entries[0].wasPrice, '100.00');
  assert.equal(bulk.entries[0].discountPercent, '20');
  assert.equal(bulk.entries[0].nowPrice, '80.00');
  assert.equal(bulk.entries[1].itemName, 'Wireless Mouse');
  assert.equal(bulk.entries[1].nowPrice, '112.00'); // 150 * 0.75 = 112.50 -> floor = 112.00
  assert.equal(bulk.entries[2].productCode, 'BS-09');
  assert.equal(bulk.entries[2].nowPrice, '280.00');

  const copy = createDuplicatedDiscountRack(bulk.entries[2]);
  assert.notEqual(copy.id, bulk.entries[2].id);
  assert.match(copy.id, /^discount-\d{13}-/);

  // Auto mode skips nowPrice
  assert.deepEqual(
    getNextDiscountRackTarget(0, 2, 'discountPercent', 'ArrowRight', false),
    { index: 1, field: 'itemName' }
  );
  assert.deepEqual(
    getNextDiscountRackTarget(1, 2, 'itemName', 'ArrowUp', false),
    { index: 0, field: 'discountPercent' }
  );

  // Manual mode visits nowPrice
  assert.deepEqual(
    getNextDiscountRackTarget(0, 2, 'discountPercent', 'ArrowRight', true),
    { index: 0, field: 'nowPrice' }
  );
  assert.deepEqual(
    getNextDiscountRackTarget(0, 2, 'wasPrice', 'ArrowDown', true),
    { index: 0, field: 'nowPrice' }
  );

  const saved = saveTemplateToList([], 'Clearance Sale', {
    offers: [],
    racks: [],
    newArrivals: [],
    discountRacks: [bulk.entries[2]],
    settings: {
      showCurrencySymbol: true,
      showCutGuides: true,
      showReferenceOnOfferLabel: false,
      discountRackSize: '3x2',
    },
  });
  const cloned = cloneTemplateWorkspace(saved.saved);
  assert.equal(cloned.discountRacks.length, 1);
  assert.notEqual(cloned.discountRacks[0].id, bulk.entries[2].id);
  assert.equal(cloned.discountRacks[0].nowPrice, '280.00');
  assert.equal(cloned.discountRacks[0].autoCalculate, true);
  assert.equal(cloned.settings.discountRackSize, '3x2');
});

test('Discount Rack supports switching between 2x3 (9/page) and 3x2 (10/page) layouts and typography', () => {
  const spec2x3 = getDiscountRackA4Spec('2x3');
  assert.equal(spec2x3.widthIn, 2);
  assert.equal(spec2x3.heightIn, 3);
  assert.equal(spec2x3.perPage, 9);

  const spec3x2 = getDiscountRackA4Spec('3x2');
  assert.equal(spec3x2.widthIn, 3);
  assert.equal(spec3x2.heightIn, 2);
  assert.equal(spec3x2.perPage, 10);

  const typo3x2 = getDiscountRackTypography('Wireless Mouse', 'MVR 100.00', 'MVR 80.00', '3x2');
  assert.match(typo3x2.itemNameClass, /10\.5pt/);
  assert.match(typo3x2.wasPriceClass, /8\.2pt/);
  assert.match(typo3x2.nowPriceClass, /20pt/);

  const discounts11: DiscountRackLabelEntry[] = Array.from({ length: 11 }, (_, i) => ({
    id: `discount-3x2-${i}`,
    itemName: `Item ${i + 1}`,
    productCode: '',
    wasPrice: '100.00',
    discountPercent: '20',
    nowPrice: '80.00',
    autoCalculate: true,
  }));

  const pages3x2 = buildA4Pages([], [], 'discountRack', [], discounts11, '3x2');
  assert.equal(pages3x2.length, 2);
  assert.equal(pages3x2[0].items.length, 10);
  assert.equal(pages3x2[1].items.length, 1);

  const summary3x2 = calculatePrintSummary([], [], 'discountRack', [], discounts11, '3x2');
  assert.equal(summary3x2.discountRackPagesCount, 2);
  assert.equal(summary3x2.totalPages, 2);
});

test('hardened numeric parsers handle MVR/thousands commas and reject scientific/hex notation', () => {
  assert.equal(parsePriceValue('1,250.00'), 1250);
  assert.equal(parsePriceValue('MVR 1,250.50'), 1250.5);
  assert.equal(parsePriceValue('1e5'), null);
  assert.equal(parsePriceValue('0x10'), null);
  assert.equal(parsePriceValue('+50'), null);
  assert.equal(parseNonNegativePriceValue('0'), 0);
  assert.equal(parseNonNegativePriceValue('MVR 0.00'), 0);
  assert.equal(parseNonNegativePriceValue('1e2'), null);
  assert.equal(parseDiscountPercent('12.75%'), 12.75);
  assert.equal(parseDiscountPercent('1e1'), null);
  assert.equal(parseDiscountPercent('0x14'), null);
  assert.equal(formatMvrPrice('0', true), 'MVR 0.00');
  assert.equal(formatMvrPrice('1,250.00', true), 'MVR 1,250.00');
  assert.equal(formatDiscountPercentBadge('12.75'), '12.75% OFF');
  assert.equal(formatDiscountPercentBadge('5.5'), '5.5% OFF');

  const offerWithNumericName = parseBulkOfferText('101, 50.00, 39.00');
  assert.equal(offerWithNumericName.errors.length, 0);
  assert.equal(offerWithNumericName.entries.length, 1);
  assert.equal(offerWithNumericName.entries[0].itemName, '101');
  assert.equal(offerWithNumericName.entries[0].wasPrice, '50.00');
  assert.equal(offerWithNumericName.entries[0].nowPrice, '39.00');
});

import {
  BOX_CONFIG_STORAGE_KEY,
  buildBoxLabelItems,
  buildBoxLabelPages,
  calculateBoxPageGeometry,
  createDefaultBoxLabelConfig,
  formatBoxNumberText,
  isBoxLabelConfigValid,
  loadBoxLabelConfig,
  saveBoxLabelConfig,
  validateBoxLabelConfig,
} from './boxLabels';

test('Box Labels default configuration generates 24 labels across 8 A4 landscape pages (3 per page)', () => {
  const def = createDefaultBoxLabelConfig();
  assert.equal(def.organizationName, 'POLICE SHOP ADDU');
  assert.equal(def.location, '(NCPLE, S. Hithadhoo)');
  assert.equal(def.contactNumber, '7935976');
  assert.equal(def.additionalLine, '');
  assert.equal(def.startingBoxNumber, '1');
  assert.equal(def.totalBoxes, '24');
  assert.equal(def.numberFormat, 'Box {number}/{total}');
  assert.equal(def.labelsPerPage, '3');
  assert.equal(def.paperSize, 'A4');
  assert.equal(def.orientation, 'landscape');
  assert.equal(def.marginMm, '10');
  assert.deepEqual(def.fontSizes, {
    organizationName: 18,
    location: 13,
    contactNumber: 12,
    boxNumber: 16,
    additionalLine: 12,
  });

  assert.equal(isBoxLabelConfigValid(def), true);

  const items = buildBoxLabelItems(def);
  assert.equal(items.length, 24);
  assert.equal(items[0].formattedBoxNumber, 'Box 1/24');
  assert.equal(items[23].formattedBoxNumber, 'Box 24/24');

  const pages = buildBoxLabelPages(def);
  assert.equal(pages.length, 8);
  assert.ok(pages.every((p) => p.items.length === 3));

  const geom = calculateBoxPageGeometry(def);
  assert.equal(geom.pageWidthMm, 297);
  assert.equal(geom.pageHeightMm, 210);
  assert.equal(geom.printableWidthMm, 277);
  assert.equal(geom.printableHeightMm, 190);
});

test('Box Labels handles different starting box numbers, labels per page, and incomplete final pages', () => {
  const startAt10 = {
    ...createDefaultBoxLabelConfig(),
    startingBoxNumber: '10',
    totalBoxes: '24',
    labelsPerPage: '3',
  };
  const items10 = buildBoxLabelItems(startAt10);
  assert.equal(items10.length, 24);
  assert.equal(items10[0].formattedBoxNumber, 'Box 10/24');
  assert.equal(items10[23].formattedBoxNumber, 'Box 33/24');

  const fourPerPage = {
    ...createDefaultBoxLabelConfig(),
    totalBoxes: '24',
    labelsPerPage: '4',
  };
  const pages4 = buildBoxLabelPages(fourPerPage);
  assert.equal(pages4.length, 6);
  assert.ok(pages4.every((p) => p.items.length === 4));

  const partialFinal = {
    ...createDefaultBoxLabelConfig(),
    totalBoxes: '25',
    labelsPerPage: '3',
  };
  const pages25 = buildBoxLabelPages(partialFinal);
  assert.equal(pages25.length, 9);
  for (let i = 0; i < 8; i++) {
    assert.equal(pages25[i].items.length, 3);
  }
  assert.equal(pages25[8].items.length, 1);
  assert.equal(pages25[8].items[0].formattedBoxNumber, 'Box 25/25');
});

test('Box Labels formats custom templates, validates inputs strictly, calculates Letter/Portrait geometry, and persists independently', () => {
  assert.equal(
    formatBoxNumberText('CARTON {number} OF {total}', 5, 24, 'POLCO'),
    'CARTON 5 OF 24'
  );
  assert.equal(
    formatBoxNumberText('{name} – BOX {number}/{total}', 2, 10, 'WAREHOUSE A'),
    'WAREHOUSE A – BOX 2/10'
  );

  const badWhitespaceOrg = {
    ...createDefaultBoxLabelConfig(),
    organizationName: '   ',
  };
  assert.ok(validateBoxLabelConfig(badWhitespaceOrg).organizationName);
  assert.equal(isBoxLabelConfigValid(badWhitespaceOrg), false);

  const badFormat = {
    ...createDefaultBoxLabelConfig(),
    numberFormat: 'BOX NO.',
  };
  assert.ok(validateBoxLabelConfig(badFormat).numberFormat);

  const badFontAndCounts = {
    ...createDefaultBoxLabelConfig(),
    startingBoxNumber: '1.5',
    totalBoxes: '0',
    labelsPerPage: '0',
    fontSizes: {
      ...createDefaultBoxLabelConfig().fontSizes,
      organizationName: 80,
      boxNumber: 3,
    },
  };
  const errs = validateBoxLabelConfig(badFontAndCounts);
  assert.ok(errs.startingBoxNumber);
  assert.ok(errs.totalBoxes);
  assert.ok(errs.labelsPerPage);
  assert.ok(errs.fontSizes?.organizationName);
  assert.ok(errs.fontSizes?.boxNumber);

  const letterPortraitGeom = calculateBoxPageGeometry({
    ...createDefaultBoxLabelConfig(),
    paperSize: 'Letter',
    orientation: 'portrait',
    marginMm: '12',
  });
  assert.equal(letterPortraitGeom.pageWidthMm, 215.9);
  assert.equal(letterPortraitGeom.pageHeightMm, 279.4);
  assert.equal(letterPortraitGeom.marginMm, 12);

  const storeMap = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => storeMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      storeMap.set(k, v);
    },
  };
  const customConfig = {
    ...createDefaultBoxLabelConfig(),
    organizationName: 'POLCO CENTRAL',
    totalBoxes: '12',
    labelsPerPage: '4',
  };
  saveBoxLabelConfig(customConfig, mockStorage);
  assert.ok(storeMap.has(BOX_CONFIG_STORAGE_KEY));
  const reloaded = loadBoxLabelConfig(mockStorage);
  assert.equal(reloaded.organizationName, 'POLCO CENTRAL');
  assert.equal(reloaded.totalBoxes, '12');
  assert.equal(reloaded.labelsPerPage, '4');
});
