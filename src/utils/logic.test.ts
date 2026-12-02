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
import { A4_SPEC, buildA4Pages, calculatePrintSummary } from './pagination';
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

test('validateOfferEntry requires WAS, NOW, and Expiry while item name/code remain optional', () => {
  const validOffer: OfferLabelEntry = {
    id: 'o1',
    itemName: '',
    productCode: '',
    wasPrice: '199.00',
    nowPrice: '149.00',
    expiryDate: '2026-12-31',
  };
  assert.equal(isOfferEntryValid(validOffer), true);

  const invalidOffer: OfferLabelEntry = {
    id: 'o2',
    itemName: 'Rice',
    productCode: 'R1',
    wasPrice: '',
    nowPrice: '0',
    expiryDate: '',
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


