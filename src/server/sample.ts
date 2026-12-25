import { config } from '~/config';
import { floorArea, type SeedHome } from '~/data/homes';
import { MAP } from '~/data/map';
import { photoSet } from '~/data/photos';
import { SHARE_IMAGES } from '~/data/share-images';
import type { Point } from '~/lib/types';

// Turns the typed sample files into rows. Nothing here knows the database, so
// the public demo can use it too.

/** Moves a point 110–220 m in a random direction. Done once, then stored. */
export function blur(point: Point): Point {
  const [min, max] = config.limits.blurMeters;
  const random = crypto.getRandomValues(new Uint32Array(2));
  const angle = (random[0]! / 2 ** 32) * Math.PI * 2;
  const distance =
    (min + (random[1]! / 2 ** 32) * (max - min)) / MAP.metersPerUnit;
  return {
    x: Math.round(point.x + Math.cos(angle) * distance),
    y: Math.round(point.y + Math.sin(angle) * distance)
  };
}

const DAY = 86_400_000;

export function seedRow(home: SeedHome, now: number) {
  const shown = home.hideAddress ? blur(home.position) : home.position;
  const set = photoSet(home.id);
  const deal: 'sale' | 'rent' =
    home.status === 'for_rent' || home.status === 'let' ? 'rent' : 'sale';
  return {
    id: home.id,
    slug: home.id,
    status: home.status,
    deal,
    type: home.type,
    title: home.title,
    summary: home.summary,
    description: home.description,
    price: home.price,
    street: home.street,
    number: home.number,
    postcode: home.postcode,
    hideAddress: home.hideAddress ?? false,
    x: home.position.x,
    y: home.position.y,
    publicX: shown.x,
    publicY: shown.y,
    neighborhoodId: home.neighborhood,
    bedrooms: home.bedrooms,
    bathrooms: home.bathrooms,
    area: floorArea(home.plan),
    plotArea: home.plotArea ?? null,
    yearBuilt: home.yearBuilt,
    level: home.level,
    energy: home.energy,
    availableFrom: home.availableFrom,
    features: home.features,
    costs: home.costs,
    nearby: home.nearby,
    plan: home.plan,
    pictures: set.map(({ id, alt, caption }) => ({ id, alt, caption })),
    featured: home.featured ?? false,
    changes: null,
    shareImage: `/share/${home.id}.jpg`,
    shareSignature: SHARE_IMAGES[home.id] ?? '',
    publishedAt: new Date(now - home.listedDaysAgo * DAY),
    closedAt: home.closedDaysAgo
      ? new Date(now - home.closedDaysAgo * DAY)
      : null,
    createdAt: new Date(now - (home.listedDaysAgo + 6) * DAY),
    updatedAt: new Date(now - (home.closedDaysAgo ?? home.listedDaysAgo) * DAY)
  };
}

/** Monday to Friday 10:00–18:00 and Saturday mornings, for every home. */
export const HOURS = [
  ...[1, 2, 3, 4, 5].map((weekday) => ({ weekday, from: '10:00', to: '18:00' })),
  { weekday: 6, from: '10:00', to: '13:00' }
];
