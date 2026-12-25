import { config } from '~/config';
import { loopFromString, type Box } from './geo';
import {
  FEATURE_KEYS,
  HOME_TYPES,
  type Feature,
  type HomeType
} from './types';

/**
 * A search as it appears in the URL. Every value is optional and the server
 * parses it again, so a shared link and a typed one are treated alike.
 */
export type HomeSearch = {
  deal?: 'sale' | 'rent';
  min?: number;
  max?: number;
  beds?: number;
  size?: number;
  type?: string;
  features?: string;
  area?: string;
  sort?: SortKey;
  page?: number;
  /** The part of the map in view: `x0.y0_x1.y1`. */
  view?: string;
  /** A loop drawn on the map: `x.y_x.y_…`. */
  loop?: string;
  /** On a phone, opens the map instead of the list. */
  show?: 'map';
};

export const SORTS = {
  newest: 'Newest first',
  'price-up': 'Price, low to high',
  'price-down': 'Price, high to low',
  largest: 'Largest first'
} as const;
export type SortKey = keyof typeof SORTS;

const whole = (value: unknown, max: number) => {
  const n = Math.round(Number(value));
  return value !== '' && value != null && Number.isFinite(n) && n > 0
    ? Math.min(n, max)
    : undefined;
};
const list = (value: unknown, allowed: readonly string[]) => {
  if (typeof value !== 'string') return undefined;
  const picked = [...new Set(value.split(','))].filter((v) =>
    allowed.includes(v)
  );
  return picked.length ? picked.sort().join(',') : undefined;
};
const slugs = (value: unknown) => {
  if (typeof value !== 'string') return undefined;
  const picked = [...new Set(value.split(','))].filter((v) =>
    /^[a-z0-9-]{1,60}$/.test(v)
  );
  return picked.length ? picked.slice(0, 20).sort().join(',') : undefined;
};

export function parseSearch(raw: Record<string, unknown>): HomeSearch {
  const out: HomeSearch = {
    deal: raw.deal === 'sale' || raw.deal === 'rent' ? raw.deal : undefined,
    min: whole(raw.min, 1e9),
    max: whole(raw.max, 1e9),
    beds: whole(raw.beds, 10),
    size: whole(raw.size, 100_000),
    type: list(raw.type, HOME_TYPES),
    features: list(raw.features, FEATURE_KEYS),
    area: slugs(raw.area),
    sort:
      typeof raw.sort === 'string' && Object.hasOwn(SORTS, raw.sort) && raw.sort !== 'newest'
        ? (raw.sort as SortKey)
        : undefined,
    page: whole(raw.page, 1000),
    view:
      typeof raw.view === 'string' && parseView(raw.view) ? raw.view : undefined,
    loop:
      typeof raw.loop === 'string' && loopFromString(raw.loop)
        ? raw.loop
        : undefined,
    show: raw.show === 'map' ? 'map' : undefined
  };
  if (out.page === 1) out.page = undefined;
  // Leave empty keys out, so they don't show up in the address bar.
  return Object.fromEntries(
    Object.entries(out).filter(([, v]) => v !== undefined)
  ) as HomeSearch;
}

export function parseView(value: string): Box | null {
  const m = /^(-?\d{1,4})\.(-?\d{1,4})_(-?\d{1,4})\.(-?\d{1,4})$/.exec(value);
  if (!m) return null;
  const box = { x0: +m[1]!, y0: +m[2]!, x1: +m[3]!, y1: +m[4]! };
  return box.x1 > box.x0 && box.y1 > box.y0 ? box : null;
}
export const viewToString = (b: Box) =>
  `${Math.round(b.x0)}.${Math.round(b.y0)}_${Math.round(b.x1)}.${Math.round(b.y1)}`;

export const split = <T extends string>(value?: string) =>
  (value ? value.split(',') : []) as T[];
export const searchTypes = (s: HomeSearch) => split<HomeType>(s.type);
export const searchFeatures = (s: HomeSearch) => split<Feature>(s.features);

/** Filters that narrow a search, not how it is shown. */
export const FILTER_KEYS = [
  'deal',
  'min',
  'max',
  'beds',
  'size',
  'type',
  'features',
  'area',
  'loop'
] as const;
export const activeFilters = (s: HomeSearch) =>
  FILTER_KEYS.filter((key) => s[key] !== undefined);

export const pageSize = config.limits.pageSize;
