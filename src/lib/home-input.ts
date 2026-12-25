import { config } from '~/config';
import { asRecord, readText } from './forms';
import {
  ENERGY,
  FEATURE_KEYS,
  HOME_TYPES,
  type Cost,
  type Energy,
  type HomeInput,
  type HomeType,
  type Nearby,
  type Opening,
  type Plan,
  type Point,
  type Room
} from './types';

export const emptyHome = (): HomeInput => ({
  title: '',
  deal: 'sale',
  type: 'apartment',
  price: null,
  summary: '',
  description: '',
  street: '',
  number: '',
  postcode: '',
  hideAddress: false,
  position: null,
  neighborhoodId: null,
  bedrooms: null,
  bathrooms: null,
  area: null,
  plotArea: null,
  yearBuilt: null,
  level: '',
  energy: null,
  availableFrom: '',
  features: [],
  costs: [],
  nearby: [],
  plan: { north: 0, floors: ['Ground floor'], rooms: [] },
  pictures: [],
  featured: false
});

const number = (value: unknown, min: number, max: number) => {
  const n = typeof value === 'number' ? value : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const whole = (value: unknown, min: number, max: number) => {
  const n = number(value, min, max);
  return n === null ? null : Math.round(n);
};
const round = (n: number | null, fallback = 0) =>
  n === null ? fallback : Math.round(n * 100) / 100;
const rows = (value: unknown, max: number) =>
  (Array.isArray(value) ? value : []).slice(0, max).map(asRecord);
const line = (value: unknown, max: number) =>
  readText(value, max).replace(/\n/g, ' ');

const openings = (value: unknown): Opening[] =>
  rows(value, 12).flatMap((o) =>
    o.side === 'u' || o.side === 'r' || o.side === 'd' || o.side === 'l'
      ? [
          {
            side: o.side,
            at: round(number(o.at, 0, 1), 0.5),
            ...(typeof o.w === 'number'
              ? { w: round(number(o.w, 0.3, 40), 1) }
              : {}),
            ...(o.open === true ? { open: true } : {})
          }
        ]
      : []
  );

function readPlan(value: unknown): Plan {
  const raw = asRecord(value);
  const floors = (Array.isArray(raw.floors) ? raw.floors : [])
    .slice(0, 6)
    .map((f) => line(f, 40) || 'Floor');
  return {
    north: Math.round(number(raw.north, -360, 360) ?? 0),
    floors: floors.length ? floors : ['Ground floor'],
    rooms: rows(raw.rooms, 40).map(
      (r, i): Room => ({
        id: line(r.id, 40) || `r${i + 1}`,
        name: line(r.name, 60),
        x: round(number(r.x, -60, 60)),
        y: round(number(r.y, -60, 60)),
        w: round(number(r.w, 0.4, 60), 3),
        d: round(number(r.d, 0.4, 60), 3),
        floor: Math.min(whole(r.floor, 0, 5) ?? 0, Math.max(0, floors.length - 1)),
        ...(r.outdoor === true ? { outdoor: true } : {}),
        windows: openings(r.windows),
        doors: openings(r.doors),
        ...(r.note ? { note: line(r.note, 200) } : {}),
        pictureId: typeof r.pictureId === 'string' ? line(r.pictureId, 80) : null
      })
    )
  };
}

/** Rebuilds a home from whatever the browser sent, field by field. */
export function readHome(value: unknown): HomeInput {
  const raw = asRecord(value);
  const at = asRecord(raw.position);
  const x = number(at.x, 0, 1000);
  const y = number(at.y, 0, 760);
  const position: Point | null =
    x === null || y === null ? null : { x: Math.round(x), y: Math.round(y) };
  return {
    title: line(raw.title, 100),
    deal: raw.deal === 'rent' ? 'rent' : 'sale',
    type: HOME_TYPES.includes(raw.type as HomeType)
      ? (raw.type as HomeType)
      : 'apartment',
    price: whole(raw.price, 0, 1e9),
    summary: line(raw.summary, 240),
    description: readText(raw.description, 6000),
    street: line(raw.street, 100),
    number: line(raw.number, 60),
    postcode: line(raw.postcode, 20),
    hideAddress: raw.hideAddress === true,
    position,
    neighborhoodId: line(raw.neighborhoodId, 60) || null,
    bedrooms: whole(raw.bedrooms, 0, 50),
    bathrooms: whole(raw.bathrooms, 0, 50),
    area: number(raw.area, 0, 100_000),
    plotArea: number(raw.plotArea, 0, 10_000_000),
    yearBuilt: whole(raw.yearBuilt, 1000, 2100),
    level: line(raw.level, 80),
    energy: ENERGY.includes(raw.energy as Energy)
      ? (raw.energy as Energy)
      : null,
    availableFrom: line(raw.availableFrom, 60),
    features: FEATURE_KEYS.filter(
      (f) => Array.isArray(raw.features) && raw.features.includes(f)
    ),
    costs: rows(raw.costs, 12).map(
      (c): Cost => ({
        label: line(c.label, 80),
        amount: whole(c.amount, 0, 1e7) ?? 0,
        per: c.per === 'year' ? 'year' : 'month'
      })
    ),
    nearby: rows(raw.nearby, 12).map(
      (n): Nearby => ({
        name: line(n.name, 80),
        kind: line(n.kind, 30),
        minutes: whole(n.minutes, 0, 600) ?? 0
      })
    ),
    plan: readPlan(raw.plan),
    pictures: rows(raw.pictures, config.limits.picturesPerHome).flatMap((p) => {
      const id = line(p.id, 80);
      const caption = line(p.caption, 120);
      return id
        ? [{ id, alt: line(p.alt, 240), ...(caption ? { caption } : {}) }]
        : [];
    }),
    featured: raw.featured === true
  };
}

export type Gap = { section: string; message: string; blocking: boolean };

/** What is missing before a home should be seen by anyone. */
export function findGaps(home: HomeInput): Gap[] {
  const gaps: Gap[] = [];
  const must = (section: string, message: string) =>
    gaps.push({ section, message, blocking: true });
  const should = (section: string, message: string) =>
    gaps.push({ section, message, blocking: false });
  if (!home.title) must('basics', 'Give the home a title.');
  if (!home.price) must('basics', 'Add a price.');
  if (!home.street) must('address', 'Add the street.');
  if (!home.neighborhoodId) must('address', 'Choose a neighborhood.');
  if (!home.position) must('address', 'Place the pin on the map.');
  if (home.bedrooms === null) must('facts', 'Add the number of bedrooms.');
  if (!home.area) must('facts', 'Add the floor area.');
  if (home.description.length < 40) must('text', 'Write a description.');
  if (!home.pictures.length) must('pictures', 'Add at least one picture.');

  if (!home.summary) should('text', 'A one-line summary shows on cards.');
  if (!home.energy) should('facts', 'No energy rating yet.');
  if (!home.number) should('address', 'No house number.');
  if (home.bathrooms === null) should('facts', 'No number of bathrooms.');
  if (home.pictures.length && home.pictures.length < 6)
    should('pictures', 'Fewer than six pictures.');
  const silent = home.pictures.filter((p) => !p.alt).length;
  if (silent)
    should(
      'pictures',
      `${silent} ${silent === 1 ? 'picture has' : 'pictures have'} no description for people who can’t see it.`
    );
  if (!home.plan.rooms.length) should('rooms', 'No rooms, so no floor plan.');
  else if (home.plan.rooms.every((r) => !r.windows.length))
    should('rooms', 'No windows on the plan, so the sun can’t be shown.');
  if (!home.costs.length) should('costs', 'No running costs.');
  if (!home.nearby.length) should('nearby', 'Nothing listed nearby.');
  if (home.hideAddress && home.number) {
    const head = home.number.split(',')[0]!.trim();
    if (
      head &&
      [home.title, home.summary, home.description].some((t) =>
        t.toLowerCase().includes(`${head} ${home.street}`.toLowerCase())
      )
    )
      should('address', 'The address is hidden, but the text gives it away.');
  }
  return gaps;
}
