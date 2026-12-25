import { config } from '~/config';
import type { Deal, HomeType, Side, Status } from './types';

const money = new Intl.NumberFormat(config.locale, {
  style: 'currency',
  currency: config.currency,
  maximumFractionDigits: 0
});

export const formatMoney = (value: number) => money.format(value);

export const formatPrice = (price: number, deal: Deal) =>
  deal === 'rent' ? `${formatMoney(price)} a month` : formatMoney(price);

/** Short enough for a map pin: €425k, €1.18m, €780. */
export function formatPin(price: number): string {
  const symbol = money.formatToParts(0).find((p) => p.type === 'currency')!;
  if (price >= 1_000_000)
    return `${symbol.value}${(price / 1_000_000).toFixed(2).replace(/0$/, '')}m`;
  if (price >= 10_000) return `${symbol.value}${Math.round(price / 1000)}k`;
  return `${symbol.value}${price.toLocaleString(config.locale)}`;
}

const SQFT = 10.7639;
const unit = config.units === 'ft2' ? 'sq ft' : 'm²';
export const areaUnit = unit;
export const toDisplayArea = (m2: number) =>
  config.units === 'ft2' ? Math.round(m2 * SQFT) : Math.round(m2);
export const fromDisplayArea = (value: number) =>
  config.units === 'ft2' ? value / SQFT : value;

export const formatArea = (m2: number) =>
  `${toDisplayArea(m2).toLocaleString(config.locale)} ${unit}`;

export const formatPlot = (m2: number) =>
  config.units === 'm2' && m2 >= 10_000
    ? `${(m2 / 10_000).toFixed(2)} ha`
    : formatArea(m2);

const feet = (m: number) => {
  const inches = Math.round(m * 39.3701);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
};
export const formatLength = (m: number) =>
  config.units === 'ft2' ? feet(m) : `${m.toFixed(1)} m`;
export const formatRoom = (w: number, d: number) =>
  config.units === 'ft2'
    ? `${feet(w)} × ${feet(d)}`
    : `${w.toFixed(1)} × ${d.toFixed(1)} m`;

export const formatBeds = (n: number) =>
  n === 0 ? 'Studio' : n === 1 ? '1 bedroom' : `${n} bedrooms`;

export const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString(config.locale)} ${n === 1 ? one : many}`;

export const STATUS_LABEL: Record<Status, string> = {
  draft: 'Draft',
  for_sale: 'For sale',
  for_rent: 'For rent',
  under_offer: 'Under offer',
  sold: 'Sold',
  let: 'Let'
};

export const TYPE_LABEL: Record<HomeType, string> = {
  studio: 'Studio',
  apartment: 'Apartment',
  loft: 'Loft',
  townhouse: 'Townhouse',
  house: 'House',
  cottage: 'Cottage',
  farmhouse: 'Farmhouse'
};

export const isOpen = (status: Status) =>
  status === 'for_sale' || status === 'for_rent' || status === 'under_offer';
export const isClosed = (status: Status) =>
  status === 'sold' || status === 'let';

/** `27, apartment 14` on Millrace reads `27 Millrace, apartment 14`. */
export function formatAddress(street: string, number: string): string {
  const [head = '', ...rest] = number.split(',').map((part) => part.trim());
  const tail = rest.length ? `, ${rest.join(', ')}` : '';
  if (!head) return street;
  return /^\d/.test(head)
    ? `${head} ${street}${tail}`
    : `${head}, ${street}${tail}`;
}

const dateFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat(config.locale, options);
  return (value: Date | number) => format.format(value);
};
export const formatDate = dateFormat({
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: config.timeZone
});
export const formatShortDate = dateFormat({
  day: 'numeric',
  month: 'short',
  timeZone: config.timeZone
});
export const formatMonth = dateFormat({
  month: 'long',
  year: 'numeric',
  timeZone: config.timeZone
});

// Wall times such as `2026-05-04T10:30` are read as UTC on purpose: they
// already are local to the city and must not shift with the reader's clock.
const wall = (local: string) =>
  new Date(`${local.length === 10 ? `${local}T00:00` : local}:00Z`);
const wallFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat(config.locale, {
    ...options,
    timeZone: 'UTC'
  });
  return (local: string) => format.format(wall(local));
};
export const formatWallDay = wallFormat({
  weekday: 'long',
  day: 'numeric',
  month: 'long'
});
export const formatWallShort = wallFormat({
  weekday: 'short',
  day: 'numeric',
  month: 'short'
});
export const formatWallTime = (local: string) => local.slice(11, 16);
export const formatWall = (local: string) =>
  `${formatWallDay(local)} at ${formatWallTime(local)}`;

const COMPASS = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west'
];
const SIDE_ANGLE: Record<Side, number> = { u: 0, r: 90, d: 180, l: 270 };

/** Compass bearing of a side of the plan, in degrees clockwise from north. */
export const bearing = (side: Side, north: number) =>
  (((SIDE_ANGLE[side] - north) % 360) + 360) % 360;
export const compass = (degrees: number) =>
  COMPASS[Math.round(degrees / 45) % 8]!;

/** The directions a room's windows face, like `south and west`. */
export function facing(windows: { side: Side }[], north: number): string {
  const names = [...new Set(windows.map((w) => compass(bearing(w.side, north))))];
  if (names.length === 0) return '';
  return names.length === 1
    ? names[0]!
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export const slugify = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f’']/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
