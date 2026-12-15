export type BoxPaperSize = 'A4' | 'Letter';
export type BoxOrientation = 'landscape' | 'portrait';

export type BoxFontElementKey =
  | 'organizationName'
  | 'location'
  | 'contactNumber'
  | 'boxNumber'
  | 'additionalLine';

export interface BoxFontSizes {
  organizationName: number;
  location: number;
  contactNumber: number;
  boxNumber: number;
  additionalLine: number;
}

export interface BoxLabelConfig {
  organizationName: string;
  location: string;
  contactNumber: string;
  additionalLine: string;
  startingBoxNumber: string;
  totalBoxes: string;
  numberFormat: string;
  fontSizes: BoxFontSizes;
  labelsPerPage: string;
  paperSize: BoxPaperSize;
  orientation: BoxOrientation;
  marginMm: string;
}

export interface BoxLabelValidationErrors {
  organizationName?: string;
  startingBoxNumber?: string;
  totalBoxes?: string;
  numberFormat?: string;
  labelsPerPage?: string;
  marginMm?: string;
  fontSizes?: Partial<Record<BoxFontElementKey, string>>;
  pageFit?: string;
}

export interface BoxLabelItem {
  index: number;
  boxNumber: number;
  totalBoxes: number;
  formattedBoxNumber: string;
}

export interface BoxLabelPage {
  pageNumber: number;
  items: BoxLabelItem[];
}

export interface BoxPageGeometry {
  paperSize: BoxPaperSize;
  orientation: BoxOrientation;
  pageWidthMm: number;
  pageHeightMm: number;
  marginMm: number;
  printableWidthMm: number;
  printableHeightMm: number;
  labelsPerPage: number;
  gapMm: number;
  labelWidthMm: number;
  labelHeightMm: number;
}

export const BOX_MIN_FONT_PT = 6;
export const BOX_MAX_FONT_PT = 72;
export const BOX_MAX_TOTAL_BOXES = 5000;
export const BOX_MAX_LABELS_PER_PAGE = 20;

export const BOX_CONFIG_STORAGE_KEY = 'polco_box_label_config_v1';

export const DEFAULT_BOX_FONT_SIZES: BoxFontSizes = {
  organizationName: 18,
  location: 13,
  contactNumber: 12,
  boxNumber: 16,
  additionalLine: 12,
};

export function createDefaultBoxLabelConfig(): BoxLabelConfig {
  return {
    organizationName: 'POLICE SHOP ADDU',
    location: '(NCPLE, S. Hithadhoo)',
    contactNumber: '7935976',
    additionalLine: '',
    startingBoxNumber: '1',
    totalBoxes: '24',
    numberFormat: 'Box {number}/{total}',
    fontSizes: { ...DEFAULT_BOX_FONT_SIZES },
    labelsPerPage: '3',
    paperSize: 'A4',
    orientation: 'landscape',
    marginMm: '10',
  };
}

export function parseStrictInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) return null;
  return parsed;
}

export function parseNonNegativeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

export function getPaperDimensionsMm(
  paperSize: BoxPaperSize,
  orientation: BoxOrientation
): { widthMm: number; heightMm: number } {
  const base =
    paperSize === 'Letter'
      ? { short: 215.9, long: 279.4 }
      : { short: 210, long: 297 };

  return orientation === 'landscape'
    ? { widthMm: base.long, heightMm: base.short }
    : { widthMm: base.short, heightMm: base.long };
}

export function hasValidBoxNumberPlaceholder(format: string): boolean {
  return /\{number\}/i.test(format);
}

export function formatBoxNumberText(
  format: string,
  boxNumber: number,
  totalBoxes: number,
  organizationName: string
): string {
  const resolved = format
    .replace(/\{number\}/gi, String(boxNumber))
    .replace(/\{total\}/gi, String(totalBoxes))
    .replace(/\{name\}/gi, organizationName.trim());
  return resolved.trim();
}

export function validateBoxLabelConfig(
  config: BoxLabelConfig
): BoxLabelValidationErrors {
  const errors: BoxLabelValidationErrors = {};

  if (
    config.organizationName.length > 0 &&
    config.organizationName.trim().length === 0
  ) {
    errors.organizationName = 'Organization name cannot contain only whitespace';
  }

  const startNum = parseStrictInteger(config.startingBoxNumber);
  if (startNum === null || startNum < 0) {
    errors.startingBoxNumber =
      'Starting box number must be a whole integer (0 or greater)';
  }

  const totalNum = parseStrictInteger(config.totalBoxes);
  if (totalNum === null || totalNum < 1) {
    errors.totalBoxes = 'Total boxes must be a positive integer (at least 1)';
  } else if (totalNum > BOX_MAX_TOTAL_BOXES) {
    errors.totalBoxes = `Total boxes cannot exceed ${BOX_MAX_TOTAL_BOXES}`;
  }

  const perPageNum = parseStrictInteger(config.labelsPerPage);
  if (perPageNum === null || perPageNum < 1) {
    errors.labelsPerPage =
      'Labels per page must be a positive integer (at least 1)';
  } else if (perPageNum > BOX_MAX_LABELS_PER_PAGE) {
    errors.labelsPerPage = `Labels per page cannot exceed ${BOX_MAX_LABELS_PER_PAGE}`;
  }

  const trimmedFormat = config.numberFormat.trim();
  if (!trimmedFormat) {
    errors.numberFormat = 'Number format cannot be empty';
  } else if (!hasValidBoxNumberPlaceholder(trimmedFormat)) {
    errors.numberFormat =
      'Format must include the {number} placeholder (e.g. Box {number}/{total})';
  } else if (
    startNum !== null &&
    totalNum !== null &&
    !formatBoxNumberText(
      trimmedFormat,
      startNum,
      totalNum,
      config.organizationName
    )
  ) {
    errors.numberFormat = 'Number format produced empty output';
  }

  const marginNum = parseNonNegativeNumber(config.marginMm);
  if (marginNum === null || marginNum > 50) {
    errors.marginMm = 'Page margins must be between 0 and 50 mm';
  }

  const fontErrors: Partial<Record<BoxFontElementKey, string>> = {};
  (
    [
      'organizationName',
      'location',
      'contactNumber',
      'boxNumber',
      'additionalLine',
    ] as BoxFontElementKey[]
  ).forEach((key) => {
    const val = config.fontSizes[key];
    if (!Number.isFinite(val) || val < BOX_MIN_FONT_PT || val > BOX_MAX_FONT_PT) {
      fontErrors[key] = `Must be ${BOX_MIN_FONT_PT}–${BOX_MAX_FONT_PT} pt`;
    }
  });
  if (Object.keys(fontErrors).length > 0) {
    errors.fontSizes = fontErrors;
  }

  if (marginNum !== null && perPageNum !== null && perPageNum >= 1) {
    const dims = getPaperDimensionsMm(config.paperSize, config.orientation);
    const printableW = dims.widthMm - marginNum * 2;
    const printableH = dims.heightMm - marginNum * 2;
    const gapMm = perPageNum > 1 ? 4 : 0;
    const labelH = (printableH - gapMm * (perPageNum - 1)) / perPageNum;
    if (printableW < 40 || labelH < 12) {
      errors.pageFit =
        'Too many labels or margins too large for the selected paper size';
    }
  }

  return errors;
}

export function isBoxLabelConfigValid(config: BoxLabelConfig): boolean {
  return Object.keys(validateBoxLabelConfig(config)).length === 0;
}

export function calculateBoxPageGeometry(
  config: BoxLabelConfig
): BoxPageGeometry {
  const { widthMm, heightMm } = getPaperDimensionsMm(
    config.paperSize,
    config.orientation
  );
  const rawMargin = parseNonNegativeNumber(config.marginMm);
  const marginMm =
    rawMargin !== null && rawMargin <= 50 ? rawMargin : 10;

  const rawPerPage = parseStrictInteger(config.labelsPerPage);
  const labelsPerPage =
    rawPerPage !== null && rawPerPage >= 1 && rawPerPage <= BOX_MAX_LABELS_PER_PAGE
      ? rawPerPage
      : 3;

  const printableWidthMm = Math.max(40, widthMm - marginMm * 2);
  const printableHeightMm = Math.max(30, heightMm - marginMm * 2);
  const gapMm =
    labelsPerPage > 1
      ? Math.min(4, Math.max(1.5, Number(((printableHeightMm / labelsPerPage) * 0.12).toFixed(2))))
      : 0;
  const labelWidthMm = printableWidthMm;
  const labelHeightMm = Math.max(
    12,
    (printableHeightMm - gapMm * (labelsPerPage - 1)) / labelsPerPage
  );

  return {
    paperSize: config.paperSize,
    orientation: config.orientation,
    pageWidthMm: widthMm,
    pageHeightMm: heightMm,
    marginMm,
    printableWidthMm,
    printableHeightMm,
    labelsPerPage,
    gapMm,
    labelWidthMm,
    labelHeightMm,
  };
}

export function buildBoxLabelItems(config: BoxLabelConfig): BoxLabelItem[] {
  const rawStart = parseStrictInteger(config.startingBoxNumber);
  const start = rawStart !== null && rawStart >= 0 ? rawStart : 1;

  const rawTotal = parseStrictInteger(config.totalBoxes);
  const total =
    rawTotal !== null && rawTotal >= 1
      ? Math.min(rawTotal, BOX_MAX_TOTAL_BOXES)
      : 24;

  const format = hasValidBoxNumberPlaceholder(config.numberFormat)
    ? config.numberFormat
    : 'Box {number}/{total}';

  const items: BoxLabelItem[] = [];
  for (let i = 0; i < total; i++) {
    const boxNumber = start + i;
    const formatted =
      formatBoxNumberText(format, boxNumber, total, config.organizationName) ||
      `Box ${boxNumber}/${total}`;
    items.push({
      index: i,
      boxNumber,
      totalBoxes: total,
      formattedBoxNumber: formatted,
    });
  }
  return items;
}

export function buildBoxLabelPages(config: BoxLabelConfig): BoxLabelPage[] {
  const items = buildBoxLabelItems(config);
  const rawPerPage = parseStrictInteger(config.labelsPerPage);
  const perPage =
    rawPerPage !== null && rawPerPage >= 1 && rawPerPage <= BOX_MAX_LABELS_PER_PAGE
      ? rawPerPage
      : 3;

  const pages: BoxLabelPage[] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push({
      pageNumber: pages.length + 1,
      items: items.slice(i, i + perPage),
    });
  }
  return pages;
}

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function resolveStorage(storage?: StorageLike): StorageLike | undefined {
  if (storage) return storage;
  if (typeof window !== 'undefined') return window.localStorage;
  return undefined;
}

export function loadBoxLabelConfig(storage?: StorageLike): BoxLabelConfig {
  const defaults = createDefaultBoxLabelConfig();
  try {
    const store = resolveStorage(storage);
    if (!store) return defaults;
    const raw = store.getItem(BOX_CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<BoxLabelConfig>;
    const fontSizes: BoxFontSizes = {
      organizationName:
        typeof parsed.fontSizes?.organizationName === 'number'
          ? parsed.fontSizes.organizationName
          : defaults.fontSizes.organizationName,
      location:
        typeof parsed.fontSizes?.location === 'number'
          ? parsed.fontSizes.location
          : defaults.fontSizes.location,
      contactNumber:
        typeof parsed.fontSizes?.contactNumber === 'number'
          ? parsed.fontSizes.contactNumber
          : defaults.fontSizes.contactNumber,
      boxNumber:
        typeof parsed.fontSizes?.boxNumber === 'number'
          ? parsed.fontSizes.boxNumber
          : defaults.fontSizes.boxNumber,
      additionalLine:
        typeof parsed.fontSizes?.additionalLine === 'number'
          ? parsed.fontSizes.additionalLine
          : defaults.fontSizes.additionalLine,
    };

    return {
      organizationName:
        typeof parsed.organizationName === 'string'
          ? parsed.organizationName
          : defaults.organizationName,
      location:
        typeof parsed.location === 'string'
          ? parsed.location
          : defaults.location,
      contactNumber:
        typeof parsed.contactNumber === 'string'
          ? parsed.contactNumber
          : defaults.contactNumber,
      additionalLine:
        typeof parsed.additionalLine === 'string'
          ? parsed.additionalLine
          : defaults.additionalLine,
      startingBoxNumber:
        typeof parsed.startingBoxNumber === 'string'
          ? parsed.startingBoxNumber
          : defaults.startingBoxNumber,
      totalBoxes:
        typeof parsed.totalBoxes === 'string'
          ? parsed.totalBoxes
          : defaults.totalBoxes,
      numberFormat:
        typeof parsed.numberFormat === 'string'
          ? parsed.numberFormat
          : defaults.numberFormat,
      fontSizes,
      labelsPerPage:
        typeof parsed.labelsPerPage === 'string'
          ? parsed.labelsPerPage
          : defaults.labelsPerPage,
      paperSize: parsed.paperSize === 'Letter' ? 'Letter' : 'A4',
      orientation:
        parsed.orientation === 'portrait' ? 'portrait' : 'landscape',
      marginMm:
        typeof parsed.marginMm === 'string'
          ? parsed.marginMm
          : defaults.marginMm,
    };
  } catch {
    return defaults;
  }
}

export function saveBoxLabelConfig(
  config: BoxLabelConfig,
  storage?: StorageLike
): void {
  try {
    const store = resolveStorage(storage);
    if (!store) return;
    store.setItem(BOX_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / privacy errors
  }
}
