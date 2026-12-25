import { and, asc, desc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import { env } from 'cloudflare:workers';
import { config } from '~/config';
import { db } from '~/db';
import {
  daysOff,
  inquiries,
  listings,
  listingViews,
  neighborhoods,
  notes,
  pictures,
  previewLinks,
  viewingHours,
  viewings
} from '~/db/schema';
import { asRecord, readText } from '~/lib/forms';
import { STATUS_LABEL, slugify } from '~/lib/format';
import { emptyHome, findGaps, readHome } from '~/lib/home-input';
import { shareSignature } from '~/lib/share';
import {
  STAGES,
  STATUSES,
  type HomeInput,
  type ListingRow,
  type Neighborhood,
  type PersonRow,
  type Picture,
  type Stage,
  type Status
} from '~/lib/types';
import { randomToken, sha256 } from './crypto';
import {
  listNeighborhoods,
  placeMap,
  previewHome,
  toPicture
} from './homes';
import { blur } from './sample';
import { ensureSeeded } from './seed';

type Row = typeof listings.$inferSelect;

export class UserError extends Error {}

const rowToInput = (row: Row): HomeInput => ({
  title: row.title,
  deal: row.deal,
  type: row.type,
  price: row.price,
  summary: row.summary,
  description: row.description,
  street: row.street,
  number: row.number,
  postcode: row.postcode,
  hideAddress: row.hideAddress,
  position: row.x != null && row.y != null ? { x: row.x, y: row.y } : null,
  neighborhoodId: row.neighborhoodId,
  bedrooms: row.bedrooms,
  bathrooms: row.bathrooms,
  area: row.area,
  plotArea: row.plotArea,
  yearBuilt: row.yearBuilt,
  level: row.level,
  energy: row.energy,
  availableFrom: row.availableFrom,
  features: row.features,
  costs: row.costs,
  nearby: row.nearby,
  plan: row.plan,
  pictures: row.pictures,
  featured: row.featured
});

/** The columns an input fills, with the position visitors will see. */
function inputToColumns(input: HomeInput, row: Row) {
  const { position, ...rest } = input;
  const unmoved =
    position !== null &&
    row.x === position.x &&
    row.y === position.y &&
    row.hideAddress &&
    row.publicX != null &&
    row.publicY != null;
  const shown = !position
    ? null
    : !input.hideAddress
      ? position
      : unmoved
        ? { x: row.publicX!, y: row.publicY! }
        : blur(position);
  return {
    ...rest,
    x: position?.x ?? null,
    y: position?.y ?? null,
    publicX: shown?.x ?? null,
    publicY: shown?.y ?? null
  };
}

async function findListing(id: string): Promise<Row> {
  const [row] = await db.select().from(listings).where(eq(listings.id, id));
  if (!row) throw new UserError('This home no longer exists.');
  return row;
}

async function freeSlug(title: string, id: string): Promise<string> {
  const base = slugify(title) || 'home';
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const [taken] = await db
      .select({ id: listings.id })
      .from(listings)
      .where(and(eq(listings.slug, slug), ne(listings.id, id)));
    if (!taken) return slug;
  }
}

export async function listListings(): Promise<ListingRow[]> {
  await ensureSeeded();
  const [rows, places, views, requests] = await Promise.all([
    db.select().from(listings).orderBy(desc(listings.updatedAt)),
    placeMap(),
    db
      .select({
        id: listingViews.listingId,
        n: sql<number>`sum(${listingViews.count})`
      })
      .from(listingViews)
      .groupBy(listingViews.listingId),
    db
      .select({ id: inquiries.listingId, n: sql<number>`count(*)` })
      .from(inquiries)
      .groupBy(inquiries.listingId)
  ]);
  const covers = rows.flatMap((r) => {
    const first = (r.changes ?? r).pictures[0];
    return first ? [first.id] : [];
  });
  const images = new Map<string, typeof pictures.$inferSelect>();
  for (let i = 0; i < covers.length; i += 90)
    for (const p of await db
      .select()
      .from(pictures)
      .where(inArray(pictures.id, covers.slice(i, i + 90))))
      images.set(p.id, p);
  return rows.map((row) => {
    const shown = row.changes ?? row;
    const cover = shown.pictures[0];
    return {
      id: row.id,
      slug: row.slug,
      title: shown.title || 'Untitled home',
      status: row.status,
      deal: shown.deal,
      price: shown.price,
      neighborhood:
        (shown.neighborhoodId && places.get(shown.neighborhoodId)?.name) || '',
      cover: cover ? toPicture(cover, images.get(cover.id)) : null,
      publishedAt: row.publishedAt?.getTime() ?? null,
      closedAt: row.closedAt?.getTime() ?? null,
      views: Number(views.find((v) => v.id === row.id)?.n ?? 0),
      requests: Number(requests.find((r) => r.id === row.id)?.n ?? 0),
      hasChanges: row.changes !== null,
      updatedAt: row.updatedAt.getTime()
    };
  });
}

export type EditorData = {
  id: string;
  slug: string;
  status: Status;
  input: HomeInput;
  hasChanges: boolean;
  library: Picture[];
  links: { id: string; createdAt: number }[];
  shareStale: boolean;
  neighborhoods: { id: string; name: string }[];
};

export async function getEditor(id: string): Promise<EditorData> {
  const row = await findListing(id);
  const [images, links, places] = await Promise.all([
    db
      .select()
      .from(pictures)
      .where(and(eq(pictures.listingId, id), eq(pictures.ready, true)))
      .orderBy(asc(pictures.createdAt)),
    db
      .select({ id: previewLinks.id, createdAt: previewLinks.createdAt })
      .from(previewLinks)
      .where(
        and(eq(previewLinks.listingId, id), isNull(previewLinks.revokedAt))
      )
      .orderBy(desc(previewLinks.createdAt)),
    listNeighborhoods()
  ]);
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    input: row.changes ?? rowToInput(row),
    hasChanges: row.changes !== null,
    library: images.map((p) => toPicture({ id: p.id, alt: '' }, p)!),
    links: links.map((l) => ({ ...l, createdAt: l.createdAt.getTime() })),
    shareStale:
      row.status !== 'draft' && row.shareSignature !== shareSignature(row),
    neighborhoods: places.map((n) => ({ id: n.id, name: n.name }))
  };
}

/** The home's page as it will look, with everything saved so far. */
export async function previewListing(id: string) {
  return previewHome(await findListing(id));
}

export async function createListing(): Promise<{ id: string }> {
  const id = crypto.randomUUID();
  const { position: _, ...empty } = emptyHome();
  await db.insert(listings).values({
    ...empty,
    id,
    slug: `draft-${id.slice(0, 8)}`,
    status: 'draft'
  });
  return { id };
}

/** Only pictures that belong to this home can be used in it. */
async function ownPictures(id: string, input: HomeInput): Promise<HomeInput> {
  const mine = new Set(
    (
      await db
        .select({ id: pictures.id })
        .from(pictures)
        .where(and(eq(pictures.listingId, id), eq(pictures.ready, true)))
    ).map((p) => p.id)
  );
  return {
    ...input,
    pictures: input.pictures.filter((p) => mine.has(p.id)),
    plan: {
      ...input.plan,
      rooms: input.plan.rooms.map((r) => ({
        ...r,
        pictureId: r.pictureId && mine.has(r.pictureId) ? r.pictureId : null
      }))
    }
  };
}

/**
 * Saves as the agent types. A draft is written straight to its row. A home
 * that is already public keeps its published version until "Publish changes".
 */
export async function saveListing(id: string, value: unknown) {
  const row = await findListing(id);
  const input = await ownPictures(id, readHome(value));
  if (row.status === 'draft') {
    await db
      .update(listings)
      .set({ ...inputToColumns(input, row), updatedAt: new Date() })
      .where(eq(listings.id, id));
    return { hasChanges: false };
  }
  const same = JSON.stringify(input) === JSON.stringify(readHome(rowToInput(row)));
  await db
    .update(listings)
    .set({ changes: same ? null : input, updatedAt: new Date() })
    .where(eq(listings.id, id));
  return { hasChanges: !same };
}

export async function discardChanges(id: string) {
  await findListing(id);
  await db.update(listings).set({ changes: null }).where(eq(listings.id, id));
}

/**
 * Publishes a draft, applies waiting edits, or changes a home's status.
 * `draft` takes it off the site.
 */
export async function setStatus(id: string, status: unknown) {
  if (!STATUSES.includes(status as Status))
    throw new UserError('Unknown status.');
  const next = status as Status;
  const row = await findListing(id);
  const input = row.changes ?? rowToInput(row);
  if (next === 'for_sale' || next === 'for_rent')
    input.deal = next === 'for_rent' ? 'rent' : 'sale';
  if (next === 'sold') input.deal = 'sale';
  if (next === 'let') input.deal = 'rent';
  if (next !== 'draft') {
    const blocking = findGaps(input).filter((g) => g.blocking);
    if (blocking.length)
      throw new UserError(
        `Before publishing: ${blocking.map((g) => g.message).join(' ')}`
      );
  }
  const closed = next === 'sold' || next === 'let';
  const now = new Date();
  const slug =
    row.status === 'draft' && !row.publishedAt
      ? next === 'draft'
        ? row.slug
        : await freeSlug(input.title, id)
      : row.slug;
  await db
    .update(listings)
    .set({
      ...inputToColumns(input, row),
      changes: null,
      status: next,
      slug,
      publishedAt: next === 'draft' ? row.publishedAt : (row.publishedAt ?? now),
      closedAt: closed ? (row.closedAt ?? now) : null,
      updatedAt: now
    })
    .where(eq(listings.id, id));
  if (next !== 'draft') await dropUnused(id, input);
  return { slug, status: next, label: STATUS_LABEL[next] };
}

/** Deletes pictures that were removed while the old page still showed them. */
async function dropUnused(id: string, input: HomeInput) {
  const used = new Set(input.pictures.map((p) => p.id));
  const unused = (
    await db
      .select()
      .from(pictures)
      .where(and(eq(pictures.listingId, id), eq(pictures.ready, true)))
  ).filter((p) => !used.has(p.id));
  if (!unused.length) return;
  await db.delete(pictures).where(
    inArray(
      pictures.id,
      unused.map((p) => p.id)
    )
  );
  await deleteKeys(unused.flatMap(pictureKeys));
}

export async function deleteListing(id: string) {
  const row = await findListing(id);
  if (row.status !== 'draft')
    throw new UserError('Take the home off the site first, then delete it.');
  const images = await db
    .select()
    .from(pictures)
    .where(eq(pictures.listingId, id));
  const keys = images.flatMap(pictureKeys);
  if (row.shareImage && !row.shareImage.startsWith('/share/'))
    keys.push(row.shareImage);
  await db.delete(listings).where(eq(listings.id, id));
  await deleteKeys(keys);
}

// Preview links

export async function createPreviewLink(id: string, origin: string) {
  await findListing(id);
  const token = randomToken();
  await db
    .insert(previewLinks)
    .values({ listingId: id, tokenHash: await sha256(token) });
  return { url: `${origin}/preview/${token}` };
}

export async function revokePreviewLink(linkId: string) {
  await db
    .update(previewLinks)
    .set({ revokedAt: new Date() })
    .where(and(eq(previewLinks.id, linkId), isNull(previewLinks.revokedAt)));
}

// Pictures

const TYPES: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg'
};
export const pictureKey = (
  p: Pick<typeof pictures.$inferSelect, 'base' | 'contentType'>,
  width: number
) => `${p.base}/${width}.${TYPES[p.contentType] ?? 'webp'}`;
const pictureKeys = (p: typeof pictures.$inferSelect) =>
  p.source === 'storage' ? p.widths.map((w) => pictureKey(p, w)) : [];

async function deleteKeys(keys: string[]) {
  if (!keys.length) return;
  try {
    await env.STORAGE.delete(keys);
  } catch (error) {
    // The rows are gone, so nothing can reach these files any more.
    console.warn('[storage] could not delete', error);
  }
}

/** Opens one direct upload per size. The browser has already resized. */
export async function startPicture(value: unknown) {
  const raw = asRecord(value);
  const id = readText(raw.listingId, 60);
  await findListing(id);
  const contentType = String(raw.contentType);
  if (!TYPES[contentType]) throw new UserError('Use a photo (JPEG, PNG or WebP).');
  const originalSize = Number(raw.originalSize);
  if (!(originalSize > 0) || originalSize > config.limits.pictureBytes)
    throw new UserError('Pictures can be up to 15 MB.');
  const files = (Array.isArray(raw.files) ? raw.files : [])
    .slice(0, 3)
    .map((f) => {
      const file = asRecord(f);
      return { width: Number(file.width), size: Number(file.size) };
    });
  if (
    !files.length ||
    files.some(
      (f) =>
        !Number.isInteger(f.width) ||
        f.width < 1 ||
        f.width > 2000 ||
        !Number.isInteger(f.size) ||
        f.size < 1 ||
        f.size > config.limits.pictureBytes
    )
  )
    throw new UserError('This picture could not be read.');
  const w = Math.round(Number(raw.w));
  const h = Math.round(Number(raw.h));
  if (!(w > 0 && w <= 2000 && h > 0 && h <= 4000))
    throw new UserError('This picture could not be read.');
  // Uploads abandoned an hour ago don't use up the home's places.
  await db
    .delete(pictures)
    .where(
      and(
        eq(pictures.listingId, id),
        eq(pictures.ready, false),
        sql`${pictures.createdAt} < ${Date.now() - 3_600_000}`
      )
    );
  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(pictures)
    .where(eq(pictures.listingId, id));
  if (n >= config.limits.picturesPerHome)
    throw new UserError(
      `A home can have ${config.limits.picturesPerHome} pictures.`
    );
  const pictureId = crypto.randomUUID();
  const base = `homes/${id}/${pictureId}`;
  const uploads = await Promise.all(
    files.map(async (file) => {
      const upload = await env.STORAGE.createUpload({
        key: pictureKey({ base, contentType }, file.width),
        size: file.size,
        contentType
      });
      return {
        width: file.width,
        id: upload.id,
        url: upload.url,
        headers: upload.headers
      };
    })
  );
  await db.insert(pictures).values({
    id: pictureId,
    listingId: id,
    source: 'storage',
    base,
    contentType,
    w,
    h,
    widths: files.map((f) => f.width).sort((a, b) => a - b),
    uploads: Object.fromEntries(uploads.map((u) => [u.width, u.id]))
  });
  return {
    pictureId,
    uploads: uploads.map(({ width, url, headers }) => ({ width, url, headers }))
  };
}

export async function finishPicture(pictureId: string): Promise<Picture> {
  const [row] = await db
    .select()
    .from(pictures)
    .where(eq(pictures.id, pictureId));
  if (!row) throw new UserError('This upload has expired. Please try again.');
  if (!row.ready) {
    await Promise.all(
      Object.values(row.uploads ?? {}).map((id) =>
        env.STORAGE.completeUpload(id)
      )
    );
    await db
      .update(pictures)
      .set({ ready: true, uploads: null })
      .where(eq(pictures.id, pictureId));
  }
  return toPicture({ id: row.id, alt: '' }, { ...row, ready: true })!;
}

/** Deletes a picture's files, unless the published page still shows it. */
export async function deletePicture(pictureId: string) {
  const [row] = await db
    .select({ picture: pictures, listing: listings })
    .from(pictures)
    .innerJoin(listings, eq(listings.id, pictures.listingId))
    .where(eq(pictures.id, pictureId));
  if (!row) return { deleted: false };
  const live =
    row.listing.status !== 'draft' &&
    row.listing.pictures.some((p) => p.id === pictureId);
  // Still on the public page: it goes when the changes are published.
  if (live) return { deleted: false };
  await db.delete(pictures).where(eq(pictures.id, pictureId));
  await deleteKeys(pictureKeys(row.picture));
  return { deleted: true };
}

// Share image, drawn in the agent's browser when a home is published

export async function startShareImage(id: string, size: number) {
  await findListing(id);
  if (!(size > 0 && size < 2_000_000))
    throw new UserError('The share image is too large.');
  const key = `share/${id}/${crypto.randomUUID()}.jpg`;
  const upload = await env.STORAGE.createUpload({
    key,
    size,
    contentType: 'image/jpeg'
  });
  return { id: upload.id, url: upload.url, headers: upload.headers };
}

export async function finishShareImage(
  id: string,
  uploadId: string,
  signature: string
) {
  const row = await findListing(id);
  const object = await env.STORAGE.completeUpload(uploadId);
  if (!object.key.startsWith(`share/${id}/`))
    throw new UserError('This file belongs to another home.');
  await db
    .update(listings)
    .set({ shareImage: object.key, shareSignature: signature })
    .where(eq(listings.id, id));
  if (row.shareImage && !row.shareImage.startsWith('/share/'))
    await deleteKeys([row.shareImage]);
}

// People

export async function listPeople(): Promise<PersonRow[]> {
  await ensureSeeded();
  const [rows, seen, written] = await Promise.all([
    db
      .select({
        person: inquiries,
        homeId: listings.id,
        homeSlug: listings.slug,
        homeTitle: listings.title
      })
      .from(inquiries)
      .leftJoin(listings, eq(listings.id, inquiries.listingId))
      .orderBy(desc(inquiries.createdAt)),
    db.select().from(viewings),
    db.select().from(notes).orderBy(desc(notes.createdAt))
  ]);
  return rows.map(({ person, homeId, homeSlug, homeTitle }) => {
    const viewing = seen.find((v) => v.inquiryId === person.id);
    return {
      id: person.id,
      kind: person.kind,
      name: person.name,
      email: person.email,
      phone: person.phone,
      message: person.message,
      stage: person.stage,
      nextStep: person.nextStep,
      nextStepOn: person.nextStepOn,
      createdAt: person.createdAt.getTime(),
      emailState: person.emailState,
      details: person.details,
      home:
        homeId && homeSlug !== null
          ? { id: homeId, slug: homeSlug, title: homeTitle ?? '' }
          : null,
      viewing: viewing
        ? {
            id: viewing.id,
            startsAt: viewing.startsAt,
            status: viewing.status,
            reply: viewing.reply
          }
        : null,
      notes: written
        .filter((n) => n.inquiryId === person.id)
        .map((n) => ({
          id: n.id,
          body: n.body,
          createdAt: n.createdAt.getTime()
        }))
    };
  });
}

export async function updatePerson(id: string, value: unknown) {
  const raw = asRecord(value);
  const set: Partial<typeof inquiries.$inferInsert> = {};
  if (STAGES.includes(raw.stage as Stage)) set.stage = raw.stage as Stage;
  if (typeof raw.nextStep === 'string')
    set.nextStep = readText(raw.nextStep, 200).replace(/\n/g, ' ');
  if (typeof raw.nextStepOn === 'string')
    set.nextStepOn = /^\d{4}-\d\d-\d\d$/.test(raw.nextStepOn)
      ? raw.nextStepOn
      : '';
  if (Object.keys(set).length)
    await db.update(inquiries).set(set).where(eq(inquiries.id, id));
}

export async function addNote(inquiryId: string, body: unknown) {
  const text = readText(body, 2000);
  if (!text) throw new UserError('Write something first.');
  await db.insert(notes).values({ inquiryId, body: text });
}

export async function deleteNote(id: string) {
  await db.delete(notes).where(eq(notes.id, id));
}

/** Removes everything held about one email address. */
export async function deletePerson(email: string) {
  const address = email.trim().toLowerCase();
  const rows = await db
    .select({ id: inquiries.id })
    .from(inquiries)
    .where(eq(inquiries.email, address));
  const ids = db
    .select({ id: inquiries.id })
    .from(inquiries)
    .where(eq(inquiries.email, address));
  // Deleted by hand as well as by cascade, in case foreign keys are off.
  await db.batch([
    db.delete(notes).where(inArray(notes.inquiryId, ids)),
    db.delete(viewings).where(inArray(viewings.inquiryId, ids)),
    db.delete(inquiries).where(eq(inquiries.email, address))
  ]);
  return { deleted: rows.length };
}

// Viewing hours

export async function getHours() {
  await ensureSeeded();
  const [hours, off, homes] = await Promise.all([
    db
      .select()
      .from(viewingHours)
      .orderBy(asc(viewingHours.weekday), asc(viewingHours.from)),
    db.select().from(daysOff).orderBy(asc(daysOff.date)),
    db
      .select({ id: listings.id, title: listings.title })
      .from(listings)
      .where(inArray(listings.status, ['for_sale', 'for_rent', 'under_offer']))
      .orderBy(asc(listings.title))
  ]);
  return { hours, daysOff: off, homes };
}

const TIME = /^([01]\d|2[0-3]):(00|30)$/;

/** Replaces the week for one home, or for every home when it is null. */
export async function saveHours(listingId: string | null, value: unknown) {
  if (listingId) await findListing(listingId);
  const rows = (Array.isArray(value) ? value : []).slice(0, 28).map((v) => {
    const raw = asRecord(v);
    const weekday = Number(raw.weekday);
    const from = String(raw.from);
    const to = String(raw.to);
    if (
      !Number.isInteger(weekday) ||
      weekday < 0 ||
      weekday > 6 ||
      !TIME.test(from) ||
      !TIME.test(to)
    )
      throw new UserError('Use whole and half hours.');
    if (to <= from) throw new UserError('Each day has to end after it starts.');
    return { listingId, weekday, from, to };
  });
  const old = db
    .delete(viewingHours)
    .where(
      listingId
        ? eq(viewingHours.listingId, listingId)
        : isNull(viewingHours.listingId)
    );
  await db.batch([
    old,
    ...rows.map((row) => db.insert(viewingHours).values(row))
  ]);
}

export async function addDayOff(value: unknown) {
  const raw = asRecord(value);
  const date = String(raw.date);
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new UserError('Pick a date.');
  const listingId = typeof raw.listingId === 'string' && raw.listingId
    ? raw.listingId
    : null;
  if (listingId) await findListing(listingId);
  await db.insert(daysOff).values({
    listingId,
    date,
    reason: readText(raw.reason, 80).replace(/\n/g, ' ')
  });
}

export async function removeDayOff(id: string) {
  await db.delete(daysOff).where(eq(daysOff.id, id));
}

// Guides

export async function saveGuide(id: string, value: unknown) {
  const raw = asRecord(value);
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  const set: Partial<Neighborhood> = {
    name: readText(raw.name, 60).replace(/\n/g, ' '),
    summary: readText(raw.summary, 240).replace(/\n/g, ' '),
    body: list(raw.body)
      .slice(0, 8)
      .map((p) => readText(p, 1500))
      .filter(Boolean),
    facts: list(raw.facts)
      .slice(0, 8)
      .map((f) => ({
        label: readText(asRecord(f).label, 60),
        value: readText(asRecord(f).value, 120)
      }))
      .filter((f) => f.label && f.value),
    goodFor: readText(raw.goodFor, 300),
    thinkTwice: readText(raw.thinkTwice, 300)
  };
  if (!set.name) throw new UserError('A neighborhood needs a name.');
  await db.update(neighborhoods).set(set).where(eq(neighborhoods.id, id));
}
