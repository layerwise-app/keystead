import { and, eq, inArray, lt, sql } from 'drizzle-orm';
import { config } from '~/config';
import { db } from '~/db';
import { counters, listings, listingViews, meta } from '~/db/schema';
import { today } from '~/lib/time';
import { CLOSED, OPEN } from './homes';
import { randomToken, sha256 } from './crypto';

/**
 * A visitor's key for today: a hash of the address with a random salt. The
 * address itself is never stored, and the salt is deleted the next day, after
 * which nobody can work the address back out of the hash.
 */
export async function visitorKey(address: string, purpose: string) {
  const key = `salt:${today()}`;
  await db.batch([
    db
      .insert(meta)
      .values({ key, value: randomToken() })
      .onConflictDoNothing(),
    db
      .delete(meta)
      .where(and(sql`${meta.key} like 'salt:%'`, lt(meta.key, key)))
  ]);
  const [salt] = await db
    .select({ value: meta.value })
    .from(meta)
    .where(eq(meta.key, key));
  return `${purpose}:${await sha256(`${salt!.value}|${purpose}|${address}`)}`;
}

/** Counts one use and says whether the visitor is still within the limit. */
export async function withinLimit(
  address: string,
  purpose: string,
  limit: number,
  minutes: number
): Promise<boolean> {
  const window = Math.floor(Date.now() / (minutes * 60_000));
  const key = `${await visitorKey(address, purpose)}:${window}`;
  const [row] = await db
    .insert(counters)
    .values({
      key,
      count: 1,
      expiresAt: new Date((window + 1) * minutes * 60_000)
    })
    .onConflictDoUpdate({
      target: counters.key,
      set: { count: sql`${counters.count} + 1` }
    })
    .returning({ count: counters.count });
  await db.delete(counters).where(lt(counters.expiresAt, new Date()));
  return row!.count <= limit;
}

export const formAllowed = (address: string) =>
  withinLimit(address, 'form', config.limits.formsPerHour, 60);

/** One view per visitor, home and day, with no cookie. */
export async function countView(slug: string, address: string): Promise<void> {
  const [home] = await db
    .select({ id: listings.id })
    .from(listings)
    .where(
      and(
        eq(listings.slug, slug),
        inArray(listings.status, [...OPEN, ...CLOSED])
      )
    );
  if (!home) return;
  if (!(await withinLimit(address, `view-${home.id}`, 1, 24 * 60))) return;
  await db
    .insert(listingViews)
    .values({ listingId: home.id, day: today(), count: 1 })
    .onConflictDoUpdate({
      target: [listingViews.listingId, listingViews.day],
      set: { count: sql`${listingViews.count} + 1` }
    });
}
