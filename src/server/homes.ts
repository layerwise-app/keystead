import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  ne,
  sql,
  type SQL
} from 'drizzle-orm';
import { db } from '~/db';
import { listings, neighborhoods, pictures, previewLinks } from '~/db/schema';
import { formatAddress, TYPE_LABEL } from '~/lib/format';
import { inBox, inPolygon, loopFromString } from '~/lib/geo';
import {
  activeFilters,
  pageSize,
  parseView,
  searchFeatures,
  searchTypes,
  split,
  type HomeSearch
} from '~/lib/search';
import { shareSignature } from '~/lib/share';
import {
  FEATURES,
  type HomeCard,
  type HomeInput,
  type Neighborhood,
  type Picture,
  type PictureRef,
  type Point,
  type PublicHome,
  type Status
} from '~/lib/types';
import { isToken, sha256 } from './crypto';
import { ensureSeeded } from './seed';

export const OPEN: Status[] = ['for_sale', 'for_rent', 'under_offer'];
export const CLOSED: Status[] = ['sold', 'let'];

type Row = typeof listings.$inferSelect;
type PictureRow = typeof pictures.$inferSelect;
type Places = Map<string, { slug: string; name: string; hasGuide: boolean }>;

export async function placeMap(): Promise<Places> {
  const rows = await db
    .select({
      id: neighborhoods.id,
      slug: neighborhoods.slug,
      name: neighborhoods.name,
      hasGuide: neighborhoods.hasGuide
    })
    .from(neighborhoods);
  return new Map(rows.map(({ id, ...rest }) => [id, rest]));
}

export function toPicture(
  ref: PictureRef,
  row: PictureRow | undefined,
  token?: string
): Picture | null {
  if (!row?.ready) return null;
  return {
    id: ref.id,
    alt: ref.alt,
    caption: ref.caption,
    w: row.w,
    h: row.h,
    src:
      row.source === 'repo'
        ? row.base
        : `/media/${row.id}${token ? `?t=${token}` : ''}`,
    sizes: row.widths
  };
}

/**
 * The only way a listing leaves the server for visitors. It names every field
 * it sends: a hidden address keeps its number, postcode and exact position
 * here, and drafts never get this far.
 */
function toCard(
  row: Row,
  places: Places,
  images: Map<string, PictureRow>,
  token?: string
): HomeCard {
  const cover = row.pictures[0];
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    deal: row.deal,
    type: row.type,
    title: row.title,
    summary: row.summary,
    price: row.price ?? 0,
    address: row.hideAddress
      ? row.street
      : formatAddress(row.street, row.number),
    addressHidden: row.hideAddress,
    position:
      row.publicX != null && row.publicY != null
        ? { x: row.publicX, y: row.publicY }
        : null,
    neighborhood: (row.neighborhoodId && places.get(row.neighborhoodId)) || null,
    bedrooms: row.bedrooms ?? 0,
    bathrooms: row.bathrooms ?? 0,
    area: row.area ?? 0,
    energy: row.energy,
    features: row.features,
    cover: cover ? toPicture(cover, images.get(cover.id), token) : null,
    publishedAt: row.publishedAt?.getTime() ?? null,
    closedAt: row.closedAt?.getTime() ?? null
  };
}

function toPublicHome(
  row: Row,
  places: Places,
  images: Map<string, PictureRow>,
  token?: string
): PublicHome {
  const shown = new Set(row.pictures.map((p) => p.id));
  return {
    ...toCard(row, places, images, token),
    description: row.description,
    plotArea: row.plotArea,
    yearBuilt: row.yearBuilt,
    level: row.level,
    availableFrom: row.availableFrom,
    costs: row.costs,
    nearby: row.nearby,
    plan: {
      ...row.plan,
      rooms: row.plan.rooms.map((room) => ({
        ...room,
        // Never name a picture that isn't published with the home.
        pictureId:
          room.pictureId && shown.has(room.pictureId) ? room.pictureId : null
      }))
    },
    pictures: row.pictures
      .map((ref) => toPicture(ref, images.get(ref.id), token))
      .filter((p) => p !== null),
    shareImage:
      row.shareImage && row.shareSignature === shareSignature(row)
        ? row.shareImage.startsWith('/share/')
          ? row.shareImage
          : `/share-image/${row.slug}`
        : null,
    updatedAt: row.updatedAt.getTime()
  };
}

async function pictureRows(ids: string[]): Promise<Map<string, PictureRow>> {
  const out = new Map<string, PictureRow>();
  // D1 allows 100 bound values in a statement.
  for (let i = 0; i < ids.length; i += 90) {
    const rows = await db
      .select()
      .from(pictures)
      .where(inArray(pictures.id, ids.slice(i, i + 90)));
    for (const row of rows) out.set(row.id, row);
  }
  return out;
}

async function toCards(rows: Row[]): Promise<HomeCard[]> {
  const [places, images] = await Promise.all([
    placeMap(),
    pictureRows(rows.flatMap((r) => (r.pictures[0] ? [r.pictures[0].id] : [])))
  ]);
  return rows.map((row) => toCard(row, places, images));
}

export type Pin = {
  id: string;
  slug: string;
  title: string;
  x: number;
  y: number;
  price: number;
  deal: 'sale' | 'rent';
  status: Status;
  approximate: boolean;
};
export type Suggestion = {
  label: string;
  count: number;
  search: HomeSearch;
};
export type SearchResult = {
  homes: HomeCard[];
  /** Matches inside the part of the map in view. */
  total: number;
  /** Matches anywhere, so the map can show what is just outside. */
  pins: Pin[];
  page: number;
  pages: number;
  suggestions: Suggestion[];
};

function conditions(s: HomeSearch): SQL[] {
  const where: SQL[] = [inArray(listings.status, OPEN)];
  if (s.deal) where.push(eq(listings.deal, s.deal));
  if (s.min) where.push(gte(listings.price, s.min));
  if (s.max) where.push(lte(listings.price, s.max));
  if (s.beds) where.push(gte(listings.bedrooms, s.beds));
  if (s.size) where.push(gte(listings.area, s.size));
  const types = searchTypes(s);
  if (types.length) where.push(inArray(listings.type, types));
  for (const feature of searchFeatures(s))
    where.push(
      sql`exists (select 1 from json_each(${listings.features}) where value = ${feature})`
    );
  const areas = split(s.area);
  if (areas.length)
    where.push(
      inArray(
        listings.neighborhoodId,
        db
          .select({ id: neighborhoods.id })
          .from(neighborhoods)
          .where(inArray(neighborhoods.slug, areas))
      )
    );
  return where;
}

const ORDER = {
  newest: [desc(listings.publishedAt), asc(listings.id)],
  'price-up': [asc(listings.price), asc(listings.id)],
  'price-down': [desc(listings.price), asc(listings.id)],
  largest: [desc(listings.area), asc(listings.id)]
};

// Loops and map views test the position visitors are shown, never the exact
// one: otherwise a shrinking loop would find a hidden address.
const shownAt = (row: { publicX: number | null; publicY: number | null }) =>
  row.publicX != null && row.publicY != null
    ? { x: row.publicX, y: row.publicY }
    : null;

function inLoop(search: HomeSearch) {
  const loop = search.loop ? loopFromString(search.loop) : null;
  return (row: { publicX: number | null; publicY: number | null }) => {
    if (!loop) return true;
    const at = shownAt(row);
    return at !== null && inPolygon(at, loop);
  };
}

async function countMatches(search: HomeSearch): Promise<number> {
  const rows = await db
    .select({ publicX: listings.publicX, publicY: listings.publicY })
    .from(listings)
    .where(and(...conditions(search)));
  return rows.filter(inLoop(search)).length;
}

const without = (s: HomeSearch, ...keys: (keyof HomeSearch)[]): HomeSearch => {
  const out = { ...s, page: undefined };
  for (const key of keys) delete out[key];
  return out;
};

/** What to relax when nothing matches, and how many homes that would show. */
async function suggest(search: HomeSearch): Promise<Suggestion[]> {
  const options: { label: string; search: HomeSearch }[] = [];
  const base = without(search, 'view');
  if (search.view) options.push({ label: 'Look at the whole map', search: base });
  if (search.loop)
    options.push({ label: 'Remove the drawn loop', search: without(base, 'loop') });
  if (search.max)
    options.push({ label: 'Remove the highest price', search: without(base, 'max') });
  if (search.min)
    options.push({ label: 'Remove the lowest price', search: without(base, 'min') });
  if (search.beds)
    options.push(
      search.beds > 1
        ? {
            label: `Accept ${search.beds - 1} or more bedrooms`,
            search: { ...base, beds: search.beds - 1 }
          }
        : { label: 'Include studios', search: without(base, 'beds') }
    );
  if (search.beds && search.beds > 1)
    options.push({ label: 'Any number of bedrooms', search: without(base, 'beds') });
  if (search.size)
    options.push({ label: 'Remove the smallest size', search: without(base, 'size') });
  if (search.type)
    options.push({
      label: `Look beyond ${searchTypes(search)
        .map((t) => TYPE_LABEL[t].toLowerCase())
        .join(' or ')}`,
      search: without(base, 'type')
    });
  for (const feature of searchFeatures(search)) {
    const rest = searchFeatures(search).filter((f) => f !== feature);
    options.push({
      label: `Do without “${FEATURES[feature].toLowerCase()}”`,
      search: { ...base, features: rest.length ? rest.join(',') : undefined }
    });
  }
  if (search.area)
    options.push({ label: 'Look in every neighborhood', search: without(base, 'area') });
  if (search.deal)
    options.push({
      label:
        search.deal === 'rent' ? 'Include homes for sale' : 'Include homes for rent',
      search: without(base, 'deal')
    });
  const counted = await Promise.all(
    options.map(async (o) => ({ ...o, count: await countMatches(o.search) }))
  );
  const useful = counted
    .filter((o) => o.count > 0)
    .sort((a, b) => a.count - b.count)
    .slice(0, 4);
  if (useful.length || activeFilters(search).length === 0) return useful;
  // No single change is enough, so try letting go of two things.
  const groups = (
    [
    { label: 'the map', keys: ['view', 'loop'] },
    { label: 'the price', keys: ['min', 'max'] },
    { label: 'the bedrooms', keys: ['beds'] },
    { label: 'the size', keys: ['size'] },
    { label: 'the type', keys: ['type'] },
    { label: 'the features', keys: ['features'] },
    { label: 'the neighborhood', keys: ['area'] }
  ] satisfies { label: string; keys: (keyof HomeSearch)[] }[]
  ).filter((g) => g.keys.some((k) => search[k]));
  const pairs = await Promise.all(
    groups.flatMap((a, i) =>
      groups.slice(i + 1).map(async (b) => {
        const wider = without(search, ...a.keys, ...b.keys);
        return {
          label: `Let go of ${a.label} and ${b.label}`,
          search: wider,
          count: await countMatches(wider)
        };
      })
    )
  );
  const all: HomeSearch = {};
  return [
    ...pairs
      .filter((o) => o.count > 0)
      .sort((a, b) => a.count - b.count)
      .slice(0, 3),
    { label: 'Clear every filter', count: await countMatches(all), search: all }
  ];
}

/** Every open home that fits a search, in order, wherever the map looks. */
export const matching = async (search: HomeSearch): Promise<Row[]> =>
  (
    await db
      .select()
      .from(listings)
      .where(and(...conditions(search)))
      .orderBy(...ORDER[search.sort ?? 'newest'])
  ).filter(inLoop(search));

export async function searchHomes(search: HomeSearch): Promise<SearchResult> {
  await ensureSeeded();
  const rows = await matching(search);
  const view = search.view ? parseView(search.view) : null;
  // A price hangs above its point, so the top edge would cut it off.
  const box = view && { ...view, y0: view.y0 + (view.y1 - view.y0) * 0.05 };
  const visible = box
    ? rows.filter((row) => {
        const at = shownAt(row);
        return at !== null && inBox(at, box);
      })
    : rows;
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const page = Math.min(search.page ?? 1, pages);
  const [homes, suggestions] = await Promise.all([
    toCards(visible.slice((page - 1) * pageSize, page * pageSize)),
    visible.length === 0 ? suggest(search) : []
  ]);
  return {
    homes,
    total: visible.length,
    page,
    pages,
    suggestions,
    pins: rows.flatMap((row) => {
      const at = shownAt(row);
      return at
        ? [
            {
              id: row.id,
              slug: row.slug,
              title: row.title,
              ...at,
              price: row.price ?? 0,
              deal: row.deal,
              status: row.status,
              approximate: row.hideAddress
            }
          ]
        : [];
    })
  };
}

/** A published home by its address, or null. Drafts are null too. */
export async function getHome(slug: string): Promise<PublicHome | null> {
  await ensureSeeded();
  const [row] = await db
    .select()
    .from(listings)
    .where(and(eq(listings.slug, slug), ne(listings.status, 'draft')));
  if (!row) return null;
  const [places, images] = await Promise.all([
    placeMap(),
    pictureRows(row.pictures.map((p) => p.id))
  ]);
  return toPublicHome(row, places, images);
}

/** Puts unsaved or unpublished edits over a stored row, for previews. */
export function withChanges(row: Row, input: HomeInput | null): Row {
  if (!input) return row;
  const { position, ...rest } = input;
  const moved = position?.x !== row.x || position?.y !== row.y;
  const shown: Point | null = !position
    ? null
    : !input.hideAddress
      ? position
      : row.hideAddress && !moved && row.publicX != null && row.publicY != null
        ? { x: row.publicX, y: row.publicY }
        : null;
  return {
    ...row,
    ...rest,
    x: position?.x ?? null,
    y: position?.y ?? null,
    publicX: shown?.x ?? null,
    publicY: shown?.y ?? null
  };
}

export async function previewHome(
  row: Row,
  token?: string
): Promise<PublicHome> {
  const merged = withChanges(row, row.changes);
  const [places, images] = await Promise.all([
    placeMap(),
    pictureRows(merged.pictures.map((p) => p.id))
  ]);
  return toPublicHome(merged, places, images, token);
}

/** The listing a live preview link opens, or null once it is revoked. */
export async function listingForToken(token: unknown): Promise<Row | null> {
  if (!isToken(token)) return null;
  const [found] = await db
    .select({ listing: listings })
    .from(previewLinks)
    .innerJoin(listings, eq(listings.id, previewLinks.listingId))
    .where(
      and(
        eq(previewLinks.tokenHash, await sha256(token)),
        isNull(previewLinks.revokedAt)
      )
    );
  return found?.listing ?? null;
}

export async function getPreview(token: unknown): Promise<PublicHome | null> {
  const row = await listingForToken(token);
  return row ? previewHome(row, token as string) : null;
}

export async function getCards(slugs: string[]): Promise<HomeCard[]> {
  await ensureSeeded();
  const wanted = [...new Set(slugs)].slice(0, 50);
  if (!wanted.length) return [];
  const rows = await db
    .select()
    .from(listings)
    .where(and(inArray(listings.slug, wanted), ne(listings.status, 'draft')));
  const cards = await toCards(rows);
  return wanted.flatMap((slug) => cards.filter((c) => c.slug === slug));
}

export async function getHomes(slugs: string[]): Promise<PublicHome[]> {
  const found = await Promise.all([...new Set(slugs)].map(getHome));
  return found.filter((home) => home !== null);
}

export async function openInNeighborhood(id: string): Promise<HomeCard[]> {
  await ensureSeeded();
  return toCards(
    await db
      .select()
      .from(listings)
      .where(and(eq(listings.neighborhoodId, id), inArray(listings.status, OPEN)))
      .orderBy(desc(listings.publishedAt))
  );
}

/** Open homes most like this one: same deal, near in price, size and place. */
export async function similarHomes(home: HomeCard): Promise<HomeCard[]> {
  const rows = await db
    .select()
    .from(listings)
    .where(
      and(
        inArray(listings.status, OPEN),
        eq(listings.deal, home.deal),
        ne(listings.id, home.id)
      )
    );
  const distance = (row: Row) =>
    Math.abs(Math.log((row.price || 1) / (home.price || 1))) * 2 +
    Math.abs((row.bedrooms ?? 0) - home.bedrooms) * 0.35 +
    (row.type === home.type ? 0 : 0.25) +
    (row.neighborhoodId === home.neighborhood?.slug ? 0 : 0.3);
  rows.sort((a, b) => distance(a) - distance(b) || a.id.localeCompare(b.id));
  return toCards(rows.slice(0, 3));
}

export async function frontPage() {
  await ensureSeeded();
  const [featured, closed, open] = await Promise.all([
    db
      .select()
      .from(listings)
      .where(and(eq(listings.featured, true), inArray(listings.status, OPEN)))
      .orderBy(desc(listings.publishedAt))
      .limit(3),
    db
      .select()
      .from(listings)
      .where(inArray(listings.status, CLOSED))
      .orderBy(desc(listings.closedAt))
      .limit(4),
    db
      .select({ neighborhoodId: listings.neighborhoodId, deal: listings.deal })
      .from(listings)
      .where(inArray(listings.status, OPEN))
  ]);
  const counts: Record<string, number> = {};
  for (const row of open)
    if (row.neighborhoodId)
      counts[row.neighborhoodId] = (counts[row.neighborhoodId] ?? 0) + 1;
  return {
    featured: await toCards(featured),
    closed: await toCards(closed),
    neighborhoods: await listNeighborhoods(),
    counts,
    open: {
      total: open.length,
      sale: open.filter((r) => r.deal === 'sale').length,
      rent: open.filter((r) => r.deal === 'rent').length
    }
  };
}

const toNeighborhood = ({
  sort: _,
  ...row
}: typeof neighborhoods.$inferSelect): Neighborhood => row;

export async function listNeighborhoods(): Promise<Neighborhood[]> {
  await ensureSeeded();
  const rows = await db
    .select()
    .from(neighborhoods)
    .orderBy(asc(neighborhoods.sort));
  return rows.map(toNeighborhood);
}

export async function getNeighborhood(slug: string) {
  await ensureSeeded();
  const [row] = await db
    .select()
    .from(neighborhoods)
    .where(and(eq(neighborhoods.slug, slug), eq(neighborhoods.hasGuide, true)));
  return row ? toNeighborhood(row) : null;
}

/** Pages that follow status: open homes only. */
export async function sitemapHomes() {
  await ensureSeeded();
  return db
    .select({ slug: listings.slug, updatedAt: listings.updatedAt })
    .from(listings)
    .where(inArray(listings.status, OPEN))
    .orderBy(asc(listings.slug));
}
