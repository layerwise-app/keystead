import { env } from 'cloudflare:workers';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '~/db';
import { listings, pictures } from '~/db/schema';
import { shareSignature } from '~/lib/share';
import { listingForToken } from './homes';
import { pictureKey } from './owner';

const missing = () =>
  new Response('Not found', {
    status: 404,
    headers: { 'cache-control': 'no-store' }
  });

/**
 * Uploaded pictures stay private in Storage and are read through here. Anyone
 * can see one that is on a published page. The owner, and people with a live
 * preview link to the same home, can see the rest.
 */
export async function servePicture(
  id: string,
  url: URL,
  isOwner: () => Promise<boolean>
): Promise<Response> {
  const [row] = await db
    .select({
      picture: pictures,
      status: listings.status,
      shown: listings.pictures
    })
    .from(pictures)
    .innerJoin(listings, eq(listings.id, pictures.listingId))
    .where(eq(pictures.id, id));
  if (!row?.picture.ready || row.picture.source !== 'storage') return missing();
  const { picture } = row;
  const published =
    row.status !== 'draft' && row.shown.some((p) => p.id === id);
  if (!published) {
    const token = url.searchParams.get('t');
    const invited =
      token !== null &&
      (await listingForToken(token))?.id === picture.listingId;
    if (!invited && !(await isOwner())) return missing();
  }
  const asked = Number(url.searchParams.get('w'));
  const width =
    picture.widths.find((w) => w >= asked) ?? picture.widths.at(-1)!;
  const object = await env.STORAGE.get(pictureKey(picture, width));
  if (!object) return missing();
  return new Response(object.body, {
    headers: {
      'content-type': picture.contentType,
      'content-length': String(object.size),
      'x-content-type-options': 'nosniff',
      // Short, so a picture disappears soon after its home is taken down.
      'cache-control': published
        ? 'public, max-age=300'
        : 'private, no-store'
    }
  });
}

export async function serveShareImage(slug: string): Promise<Response> {
  const [row] = await db
    .select()
    .from(listings)
    .where(and(eq(listings.slug, slug), ne(listings.status, 'draft')));
  if (!row?.shareImage || row.shareSignature !== shareSignature(row))
    return missing();
  const object = await env.STORAGE.get(row.shareImage);
  if (!object) return missing();
  return new Response(object.body, {
    headers: {
      'content-type': 'image/jpeg',
      'content-length': String(object.size),
      'cache-control': 'public, max-age=300'
    }
  });
}
