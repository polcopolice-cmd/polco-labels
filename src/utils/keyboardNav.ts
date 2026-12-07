export type OfferField =
  | 'itemName'
  | 'productCode'
  | 'wasPrice'
  | 'nowPrice'
  | 'expiryDate';

export type RackField = 'itemName' | 'productCode' | 'rackPrice';

export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

const OFFER_ORDER: OfferField[] = [
  'itemName',
  'productCode',
  'wasPrice',
  'nowPrice',
  'expiryDate',
];

const RACK_ORDER: RackField[] = ['itemName', 'productCode', 'rackPrice'];

export function isArrowKey(key: string): key is ArrowKey {
  return (
    key === 'ArrowUp' ||
    key === 'ArrowDown' ||
    key === 'ArrowLeft' ||
    key === 'ArrowRight'
  );
}

export function shouldNavigateHorizontally(
  input: {
    type: string;
    value: string;
    selectionStart: number | null;
    selectionEnd: number | null;
  },
  direction: 'left' | 'right'
): boolean {
  if (input.type === 'date') {
    return false;
  }
  const { value, selectionStart, selectionEnd } = input;
  if (selectionStart === null || selectionEnd === null) {
    return true;
  }
  if (selectionStart !== selectionEnd) {
    return false;
  }
  if (direction === 'left') {
    return selectionStart === 0;
  }
  return selectionEnd === value.length;
}

export function getNextOfferTarget(
  index: number,
  total: number,
  field: OfferField,
  key: ArrowKey
): { index: number; field: OfferField } | null {
  if (total <= 0 || index < 0 || index >= total) return null;

  if (key === 'ArrowDown') {
    if (field === 'itemName') return { index, field: 'wasPrice' };
    if (field === 'productCode') return { index, field: 'nowPrice' };
    if (field === 'wasPrice' || field === 'nowPrice') {
      return { index, field: 'expiryDate' };
    }
    return index + 1 < total ? { index: index + 1, field: 'itemName' } : null;
  }

  if (key === 'ArrowUp') {
    if (field === 'expiryDate') return { index, field: 'wasPrice' };
    if (field === 'wasPrice') return { index, field: 'itemName' };
    if (field === 'nowPrice') return { index, field: 'productCode' };
    return index - 1 >= 0 ? { index: index - 1, field: 'expiryDate' } : null;
  }

  const pos = OFFER_ORDER.indexOf(field);
  if (key === 'ArrowRight') {
    if (pos < OFFER_ORDER.length - 1) {
      return { index, field: OFFER_ORDER[pos + 1] };
    }
    return index + 1 < total ? { index: index + 1, field: 'itemName' } : null;
  }

  if (pos > 0) {
    return { index, field: OFFER_ORDER[pos - 1] };
  }
  return index - 1 >= 0 ? { index: index - 1, field: 'expiryDate' } : null;
}

export function getNextRackTarget(
  index: number,
  total: number,
  field: RackField,
  key: ArrowKey
): { index: number; field: RackField } | null {
  if (total <= 0 || index < 0 || index >= total) return null;

  if (key === 'ArrowDown') {
    return index + 1 < total ? { index: index + 1, field } : null;
  }
  if (key === 'ArrowUp') {
    return index - 1 >= 0 ? { index: index - 1, field } : null;
  }

  const pos = RACK_ORDER.indexOf(field);
  if (key === 'ArrowRight') {
    if (pos < RACK_ORDER.length - 1) {
      return { index, field: RACK_ORDER[pos + 1] };
    }
    return index + 1 < total ? { index: index + 1, field: 'itemName' } : null;
  }

  if (pos > 0) {
    return { index, field: RACK_ORDER[pos - 1] };
  }
  return index - 1 >= 0 ? { index: index - 1, field: 'rackPrice' } : null;
}

export type NewArrivalField = 'itemName' | 'productCode' | 'price';

const NEW_ARRIVAL_ORDER: NewArrivalField[] = ['itemName', 'productCode', 'price'];

export function getNextNewArrivalTarget(
  index: number,
  total: number,
  field: NewArrivalField,
  key: ArrowKey
): { index: number; field: NewArrivalField } | null {
  if (total <= 0 || index < 0 || index >= total) return null;

  if (key === 'ArrowDown') {
    return index + 1 < total ? { index: index + 1, field } : null;
  }
  if (key === 'ArrowUp') {
    return index - 1 >= 0 ? { index: index - 1, field } : null;
  }

  const pos = NEW_ARRIVAL_ORDER.indexOf(field);
  if (key === 'ArrowRight') {
    if (pos < NEW_ARRIVAL_ORDER.length - 1) {
      return { index, field: NEW_ARRIVAL_ORDER[pos + 1] };
    }
    return index + 1 < total ? { index: index + 1, field: 'itemName' } : null;
  }

  if (pos > 0) {
    return { index, field: NEW_ARRIVAL_ORDER[pos - 1] };
  }
  return index - 1 >= 0 ? { index: index - 1, field: 'price' } : null;
}

export type DiscountRackField =
  | 'itemName'
  | 'productCode'
  | 'wasPrice'
  | 'discountPercent'
  | 'nowPrice';

export function getNextDiscountRackTarget(
  index: number,
  total: number,
  field: DiscountRackField,
  key: ArrowKey,
  allowNowPriceEdit: boolean
): { index: number; field: DiscountRackField } | null {
  if (total <= 0 || index < 0 || index >= total) return null;

  const order: DiscountRackField[] = allowNowPriceEdit
    ? ['itemName', 'productCode', 'wasPrice', 'discountPercent', 'nowPrice']
    : ['itemName', 'productCode', 'wasPrice', 'discountPercent'];

  if (key === 'ArrowDown') {
    if (field === 'itemName') return { index, field: 'wasPrice' };
    if (field === 'productCode') return { index, field: 'discountPercent' };
    if (
      (field === 'wasPrice' || field === 'discountPercent') &&
      allowNowPriceEdit
    ) {
      return { index, field: 'nowPrice' };
    }
    return index + 1 < total ? { index: index + 1, field: 'itemName' } : null;
  }

  if (key === 'ArrowUp') {
    if (field === 'nowPrice') return { index, field: 'discountPercent' };
    if (field === 'wasPrice') return { index, field: 'itemName' };
    if (field === 'discountPercent') return { index, field: 'productCode' };
    return index - 1 >= 0
      ? { index: index - 1, field: order[order.length - 1] }
      : null;
  }

  const pos = order.indexOf(field);
  if (key === 'ArrowRight') {
    if (pos !== -1 && pos < order.length - 1) {
      return { index, field: order[pos + 1] };
    }
    return index + 1 < total ? { index: index + 1, field: 'itemName' } : null;
  }

  if (pos > 0) {
    return { index, field: order[pos - 1] };
  }
  return index - 1 >= 0
    ? { index: index - 1, field: order[order.length - 1] }
    : null;
}

