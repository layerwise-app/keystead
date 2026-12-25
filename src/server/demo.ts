import { config } from '~/config';
import { demoPeople } from '~/data/demo-people';
import { homes } from '~/data/homes';
import { QUARTERS } from '~/data/map';
import { neighborhoods } from '~/data/neighborhoods';
import { photoSet } from '~/data/photos';
import { addDays, today, weekday } from '~/lib/time';
import type { HomeInput, ListingRow, PersonRow } from '~/lib/types';
import type { EditorData } from './owner';
import { seedRow } from './sample';

// The public demo is built from the typed sample files alone. It never opens
// the database, so it can't change anything or show anyone's real data.

const DAY = 86_400_000;

function row(id: string) {
  const home = homes.find((h) => h.id === id);
  return home ? seedRow(home, Date.now()) : null;
}

export function demoListings(): ListingRow[] {
  return homes.map((home, i) => {
    const r = seedRow(home, Date.now());
    const listed = home.listedDaysAgo - (home.closedDaysAgo ?? 0);
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      status: r.status,
      deal: r.deal,
      price: r.price,
      neighborhood:
        neighborhoods.find((n) => n.id === r.neighborhoodId)?.name ?? '',
      cover: photoSet(home.id)[0] ?? null,
      publishedAt: r.publishedAt.getTime(),
      closedAt: r.closedAt?.getTime() ?? null,
      views: Math.round(listed * (6 + ((i * 7) % 11)) + 14),
      requests: Math.max(
        demoPeople.filter((p) => p.home === home.id).length,
        Math.round(listed / 7)
      ),
      hasChanges: false,
      updatedAt: r.updatedAt.getTime()
    };
  });
}

export function demoEditor(id: string): EditorData | null {
  const r = row(id);
  if (!r) return null;
  const quarter = QUARTERS.find((q) => q.id === r.neighborhoodId);
  const input: HomeInput = {
    title: r.title,
    deal: r.deal,
    type: r.type,
    price: r.price,
    summary: r.summary,
    description: r.description,
    street: r.street,
    // The demo is public, so a hidden address stays hidden here too.
    number: r.hideAddress ? 'Hidden in the demo' : r.number,
    postcode: r.hideAddress ? '' : r.postcode,
    hideAddress: r.hideAddress,
    position: r.hideAddress
      ? (quarter?.label ?? null)
      : { x: r.x, y: r.y },
    neighborhoodId: r.neighborhoodId,
    bedrooms: r.bedrooms,
    bathrooms: r.bathrooms,
    area: r.area,
    plotArea: r.plotArea,
    yearBuilt: r.yearBuilt,
    level: r.level,
    energy: r.energy,
    availableFrom: r.availableFrom,
    features: r.features,
    costs: r.costs,
    nearby: r.nearby,
    plan: r.plan,
    pictures: r.pictures,
    featured: r.featured
  };
  return {
    id: r.id,
    slug: r.slug,
    status: r.status,
    input,
    hasChanges: false,
    library: photoSet(id),
    links: [],
    shareStale: false,
    neighborhoods: neighborhoods.map(({ id: key, name }) => ({ id: key, name }))
  };
}

/** There are no viewings on Sundays, so those move to Monday. */
const weekdayFrom = (day: string) =>
  weekday(day) === 0 ? addDays(day, 1) : day;

export function demoPeopleRows(): PersonRow[] {
  const now = Date.now();
  const day = today();
  return demoPeople.map((p, i) => {
    const home = p.home ? row(p.home) : null;
    return {
      id: `demo-${i + 1}`,
      kind: p.kind,
      name: p.name,
      email: p.email,
      phone: p.phone,
      message: p.message,
      stage: p.stage,
      nextStep: p.nextStep,
      nextStepOn: p.nextOn === undefined ? '' : addDays(day, p.nextOn),
      createdAt: now - p.ago * DAY,
      emailState: 'sent',
      details: p.details,
      home: home ? { id: home.id, slug: home.slug, title: home.title } : null,
      viewing: p.viewing
        ? {
            id: `demo-viewing-${i + 1}`,
            startsAt: `${weekdayFrom(addDays(day, p.viewing.on))}T${p.viewing.time}`,
            status: p.viewing.status,
            reply: p.viewing.reply ?? ''
          }
        : null,
      notes: (p.notes ?? []).map(([ago, body], k) => ({
        id: `demo-note-${i}-${k}`,
        body,
        createdAt: now - ago * DAY
      }))
    };
  });
}

export function demoHours() {
  return {
    hours: [1, 2, 3, 4, 5, 6].map((day) => ({
      id: `demo-${day}`,
      listingId: null,
      weekday: day,
      from: '10:00',
      to: day === 6 ? '13:00' : '18:00'
    })),
    daysOff: [
      {
        id: 'demo-off',
        listingId: null,
        date: addDays(today(), 11),
        reason: 'Harbor day'
      }
    ],
    homes: homes
      .filter((h) => !h.closedDaysAgo)
      .map(({ id, title }) => ({ id, title }))
  };
}

export const demoGuides = () => neighborhoods;
export const demoEnabled = () => config.demo.enabled;
