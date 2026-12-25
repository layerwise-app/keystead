import { eq } from 'drizzle-orm';
import { homes } from '~/data/homes';
import { neighborhoods as seedNeighborhoods } from '~/data/neighborhoods';
import { PHOTO_WIDTHS, photoSet } from '~/data/photos';
import { db } from '~/db';
import {
  listings,
  meta,
  neighborhoods,
  pictures,
  viewingHours
} from '~/db/schema';
import { HOURS, seedRow } from './sample';

let seeded: Promise<void> | null = null;

/** Copies the sample content into an empty database, once. */
export function ensureSeeded(): Promise<void> {
  // While developing, look every time, so `pnpm run sample:reset` shows at once.
  if (import.meta.env.DEV) return seed();
  seeded ??= seed().catch((error) => {
    seeded = null;
    throw error;
  });
  return seeded;
}

export async function seed(): Promise<void> {
  const [done] = await db
    .select({ value: meta.value })
    .from(meta)
    .where(eq(meta.key, 'seeded'));
  if (done) return;
  const now = Date.now();
  // Fixed ids and "do nothing" make this safe if two first visits race.
  await db.batch([
    db
      .insert(meta)
      .values({ key: 'seeding', value: String(now) })
      .onConflictDoNothing(),
    ...seedNeighborhoods.map((n, sort) =>
      db.insert(neighborhoods).values({ ...n, sort }).onConflictDoNothing()
    ),
    ...homes.map((home) =>
      db.insert(listings).values(seedRow(home, now)).onConflictDoNothing()
    ),
    ...homes.flatMap((home) =>
      photoSet(home.id).map((p) =>
        db
          .insert(pictures)
          .values({
            id: p.id,
            listingId: home.id,
            source: 'repo',
            base: p.src,
            w: p.w,
            h: p.h,
            widths: PHOTO_WIDTHS,
            ready: true
          })
          .onConflictDoNothing()
      )
    ),
    ...HOURS.map((h) =>
      db
        .insert(viewingHours)
        .values({ id: `week-${h.weekday}`, listingId: null, ...h })
        .onConflictDoNothing()
    ),
    db
      .insert(meta)
      .values({ key: 'seeded', value: new Date(now).toISOString() })
      .onConflictDoNothing()
  ]);
}
