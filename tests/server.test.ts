import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { config } from '~/config';
import { homes as seedHomes } from '~/data/homes';
import { db } from '~/db';
import {
  counters,
  emailDays,
  inquiries,
  listings,
  meta,
  notes,
  pictures,
  viewings
} from '~/db/schema';
import { peopleCsv, csvCell } from '~/lib/csv';
import { inPolygon, loopFromString, loopToString } from '~/lib/geo';
import { emptyHome } from '~/lib/home-input';
import { parseSearch, viewToString, type HomeSearch } from '~/lib/search';
import { addDays, addMinutes, today, weekday } from '~/lib/time';
import type { HomeInput } from '~/lib/types';
import * as homes from '~/server/homes';
import { servePicture } from '~/server/media';
import { takeEmail } from '~/server/mail';
import * as owner from '~/server/owner';
import * as visits from '~/server/viewings';
import { countView } from '~/server/visitors';
import { files, mail, miniflare, sent } from './support/cloudflare';

const DRAFT = 'Unfinished house nobody may see';
const visitor = (address: string) => ({
  address,
  origin: 'https://keystead.test'
});
const nobody = async () => false;
let rows: (typeof listings.$inferSelect)[];

/** Uploads a picture the way the browser does. */
async function upload(listingId: string) {
  const started = await owner.startPicture({
    listingId,
    contentType: 'image/webp',
    originalSize: 1000,
    w: 1600,
    h: 1067,
    files: [
      { width: 480, size: 10 },
      { width: 1600, size: 30 }
    ]
  });
  await owner.finishPicture(started.pictureId);
  return started.pictureId;
}
const ready = (title: string, pictureId: string): HomeInput => ({
  ...emptyHome(),
  title,
  price: 250_000,
  summary: 'One line.',
  description: 'Long enough to say something true about this house.',
  street: 'Millrace',
  number: '4',
  postcode: 'PV3 9ZZ',
  neighborhoodId: 'weir-end',
  position: { x: 460, y: 200 },
  bedrooms: 2,
  bathrooms: 1,
  area: 80,
  pictures: [{ id: pictureId, alt: 'The house' }]
});

let draft: { id: string; picture: string };
beforeAll(async () => {
  await homes.searchHomes({});
  const { id } = await owner.createListing();
  const picture = await upload(id);
  await owner.saveListing(id, ready(DRAFT, picture));
  draft = { id, picture };
  // House numbers nothing else on a page could contain.
  await db
    .update(listings)
    .set({ number: 'Secret 4417' })
    .where(eq(listings.hideAddress, true));
  rows = await db.select().from(listings);
});
afterAll(() => miniflare.dispose());
beforeEach(async () => {
  mail.error = null;
  sent.length = 0;
  await db.delete(counters);
});

describe('search', () => {
  const loop = loopToString([
    { x: 280, y: 120 },
    { x: 560, y: 120 },
    { x: 560, y: 400 },
    { x: 280, y: 400 }
  ]);
  /** The same rules, written out again without SQL. */
  const expected = (s: HomeSearch) =>
    rows
      .filter((r) => {
        const polygon = s.loop ? loopFromString(s.loop) : null;
        const kinds = s.type?.split(',');
        const areas = s.area?.split(',');
        return (
          ['for_sale', 'for_rent', 'under_offer'].includes(r.status) &&
          (!s.deal || r.deal === s.deal) &&
          (!s.min || r.price! >= s.min) &&
          (!s.max || r.price! <= s.max) &&
          (!s.beds || r.bedrooms! >= s.beds) &&
          (!s.size || r.area! >= s.size) &&
          (!kinds || kinds.includes(r.type)) &&
          (s.features?.split(',') ?? []).every((f) =>
            r.features.includes(f as never)
          ) &&
          (!areas || areas.includes(r.neighborhoodId!)) &&
          (!polygon ||
            inPolygon({ x: r.publicX!, y: r.publicY! }, polygon))
        );
      })
      .map((r) => r.id)
      .sort();
  /** Every page of a search. */
  async function found(search: HomeSearch) {
    const ids: string[] = [];
    const first = await homes.searchHomes(search);
    ids.push(...first.homes.map((h) => h.id));
    for (let page = 2; page <= first.pages; page++)
      ids.push(
        ...(await homes.searchHomes({ ...search, page })).homes.map((h) => h.id)
      );
    expect(first.total).toBe(ids.length);
    return ids;
  }

  const each: HomeSearch[] = [
    {},
    { deal: 'sale' },
    { deal: 'rent' },
    { min: 300_000 },
    { max: 400_000 },
    { beds: 1 },
    { beds: 3 },
    { size: 90 },
    { type: 'apartment' },
    { type: 'cottage,farmhouse' },
    { features: 'garden' },
    { features: 'garden,parking' },
    { area: 'weir-end' },
    { area: 'upper-fallow,weir-end' },
    { loop }
  ];
  it.each(each)('filters by %o', async (search) => {
    const ids = await found(parseSearch(search));
    expect([...ids].sort()).toEqual(expected(search));
    expect(ids.length).toBeGreaterThan(0);
  });

  it('gives the same answer for every combination of filters', async () => {
    const values: [keyof HomeSearch, unknown[]][] = [
      ['deal', [undefined, 'sale', 'rent']],
      ['min', [undefined, 1000]],
      ['max', [undefined, 600_000]],
      ['beds', [undefined, 2]],
      ['size', [undefined, 80]],
      ['type', [undefined, 'apartment,loft']],
      ['features', [undefined, 'pets']],
      ['area', [undefined, 'ropewalk,weir-end']],
      ['loop', [undefined, loop]]
    ];
    let searches: HomeSearch[] = [{}];
    for (const [key, options] of values)
      searches = searches.flatMap((s) =>
        options.map((o) => (o === undefined ? s : { ...s, [key]: o }))
      );
    expect(searches).toHaveLength(768);
    const mistakes: unknown[] = [];
    for (let i = 0; i < searches.length; i += 24)
      await Promise.all(
        searches.slice(i, i + 24).map(async (search) => {
          const ids = (await homes.matching(search)).map((r) => r.id).sort();
          if (ids.join() !== expected(search).join())
            mistakes.push({ search, ids });
        })
      );
    expect(mistakes).toEqual([]);
  });

  it('sorts and pages without losing or repeating a home', async () => {
    for (const sort of ['newest', 'price-up', 'price-down', 'largest'] as const) {
      const ids = await found({ sort });
      expect(new Set(ids).size).toBe(expected({}).length);
      const price = ids.map((id) => rows.find((r) => r.id === id)!.price!);
      if (sort === 'price-up')
        expect(price).toEqual([...price].sort((a, b) => a - b));
    }
  });

  it('shows only the part of the map in view, and pins for the rest', async () => {
    const view = viewToString({ x0: 700, y0: 100, x1: 1000, y1: 600 });
    const { homes: seen, pins } = await homes.searchHomes({ view });
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((h) => h.position!.x >= 700)).toBe(true);
    expect(pins.length).toBeGreaterThan(seen.length);
  });

  it('says which filter to relax, and is right about how many that shows', async () => {
    const one = await homes.searchHomes({ area: 'weir-end', beds: 4 });
    const many = await homes.searchHomes({
      deal: 'rent',
      beds: 4,
      max: 900,
      area: 'weir-end'
    });
    for (const result of [one, many]) {
      expect(result.total).toBe(0);
      expect(result.suggestions.length).toBeGreaterThan(1);
      for (const s of result.suggestions)
        expect((await homes.searchHomes(s.search)).total).toBe(s.count);
    }
  });

  it('ignores nonsense in the address', () => {
    expect(
      parseSearch({
        deal: 'theft',
        beds: '-2',
        max: 'NaN',
        type: "house' or 1=1",
        loop: '1.1_2.2',
        view: '9.9_1.1',
        sort: 'constructor'
      })
    ).toEqual({});
  });
});

describe('drafts', () => {
  it('are missing from everything visitors can load', async () => {
    const slug = rows.find((r) => r.id === draft.id)!.slug;
    const everything = await Promise.all([
      homes.searchHomes({}),
      homes.searchHomes({ loop: '440.180_480.180_480.220_440.220' }),
      homes.frontPage(),
      homes.openInNeighborhood('weir-end'),
      homes.sitemapHomes(),
      homes.getCards([slug, draft.id]),
      homes.getHomes([slug, draft.id]),
      homes.getHome(slug),
      visits.getSlots(slug)
    ]);
    const text = JSON.stringify(everything);
    expect(text).not.toContain(DRAFT);
    expect(text).not.toContain(draft.id);
    expect(everything.at(-1)).toEqual([]);
  });

  it('cannot be asked about or viewed', async () => {
    const { slug } = rows.find((r) => r.id === draft.id)!;
    const person = { name: 'Ada', email: 'ada@example.com', message: 'Hello' };
    const asked = await visits.sendInquiry(
      { ...person, kind: 'message', slug },
      visitor('1')
    );
    expect(asked.ok).toBe(false);
  });

  it('keep their pictures private until a live preview link is used', async () => {
    const url = (t = '') => new URL(`https://x.test/media/a?w=480${t}`);
    expect((await servePicture(draft.picture, url(), nobody)).status).toBe(404);

    const link = await owner.createPreviewLink(draft.id, 'https://x.test');
    const token = link.url.split('/').pop()!;
    expect(token).toMatch(/^[0-9a-f]{32}$/);
    expect((await homes.getPreview(token))?.title).toBe(DRAFT);
    const invited = await servePicture(draft.picture, url(`&t=${token}`), nobody);
    expect(invited.status).toBe(200);
    expect(invited.headers.get('cache-control')).toContain('no-store');

    const { links } = await owner.getEditor(draft.id);
    expect(JSON.stringify(links)).not.toContain(token);
    await owner.revokePreviewLink(links[0]!.id);
    expect(await homes.getPreview(token)).toBeNull();
    expect(
      (await servePicture(draft.picture, url(`&t=${token}`), nobody)).status
    ).toBe(404);
  });

  it('do not open with a token for another home', async () => {
    const other = await owner.createListing();
    const link = await owner.createPreviewLink(other.id, 'https://x.test');
    const url = new URL(
      `https://x.test/media/a?t=${link.url.split('/').pop()}`
    );
    expect((await servePicture(draft.picture, url, nobody)).status).toBe(404);
    await owner.deleteListing(other.id);
  });

  it('are not published while something necessary is missing', async () => {
    const { id } = await owner.createListing();
    await expect(owner.setStatus(id, 'for_sale')).rejects.toThrow(
      /Before publishing/
    );
    await owner.deleteListing(id);
  });
});

describe('a home from draft to sold', () => {
  it('appears, keeps edits back, and leaves again', async () => {
    const { id } = await owner.createListing();
    const first = await upload(id);
    await owner.saveListing(id, ready('Lifecycle house', first));
    const { slug } = await owner.setStatus(id, 'for_sale');
    expect(slug).toBe('lifecycle-house');
    expect((await homes.searchHomes({ max: 260_000 })).pins.map((p) => p.slug))
      .toContain(slug);

    // An edit waits, and so does the picture that comes with it.
    const second = await upload(id);
    await owner.saveListing(id, ready('Renamed house', second));
    expect((await homes.getHome(slug))?.title).toBe('Lifecycle house');
    const url = new URL('https://x.test/media/a?w=480');
    expect((await servePicture(first, url, nobody)).status).toBe(200);
    expect((await servePicture(second, url, nobody)).status).toBe(404);

    await owner.setStatus(id, 'for_sale');
    expect((await homes.getHome(slug))?.title).toBe('Renamed house');
    expect((await servePicture(second, url, nobody)).status).toBe(200);
    // The picture that was replaced is gone for good.
    expect((await servePicture(first, url, nobody)).status).toBe(404);
    expect([...files.keys()].some((k) => k.includes(first))).toBe(false);

    const listed = async () =>
      (await homes.sitemapHomes()).some((h) => h.slug === slug);
    expect(await listed()).toBe(true);
    await owner.setStatus(id, 'sold');
    expect(await listed()).toBe(false);
    expect((await homes.searchHomes({ max: 260_000 })).pins.map((p) => p.slug))
      .not.toContain(slug);

    await owner.setStatus(id, 'draft');
    expect(await homes.getHome(slug)).toBeNull();
    await owner.deleteListing(id);
    expect([...files.keys()].some((k) => k.includes(id))).toBe(false);
  });

  it('takes 30 pictures and refuses files that are too large', async () => {
    const { id } = await owner.createListing();
    await db.insert(pictures).values(
      Array.from({ length: 6 }, (_, i) => ({
        id: `full-${i}`,
        listingId: id,
        source: 'storage' as const,
        base: 'x',
        contentType: 'image/webp',
        w: 1,
        h: 1,
        widths: [1],
        ready: true
      }))
    );
    for (let i = 0; i < 24; i++) await upload(id);
    await expect(upload(id)).rejects.toThrow(/30 pictures/);
    await expect(
      owner.startPicture({
        listingId: draft.id,
        contentType: 'image/jpeg',
        originalSize: 15 * 1024 * 1024 + 1,
        files: []
      })
    ).rejects.toThrow(/15 MB/);
    await owner.deleteListing(id);
  });
});

describe('hidden addresses', () => {
  const NUMBER = 'Secret 4417';
  const hidden = seedHomes.filter((h) => h.hideAddress);

  it('leave the server as a street and a moved position', async () => {
    expect(hidden.length).toBeGreaterThan(0);
    for (const seed of hidden) {
      const home = (await homes.getHome(seed.id))!;
      const text = JSON.stringify([
        home,
        await homes.searchHomes({ area: seed.neighborhood }),
        await homes.getCards([seed.id]),
        await homes.similarHomes(home)
      ]);
      expect(home.address).toBe(seed.street);
      expect(text).not.toContain(NUMBER);
      expect(text).not.toContain(seed.postcode);
      expect(text).not.toContain(
        JSON.stringify(seed.position).slice(1, -1)
      );
      const moved = Math.hypot(
        home.position!.x - seed.position.x,
        home.position!.y - seed.position.y
      );
      expect(moved).toBeGreaterThan(5);
    }
  });

  it('cannot be found by drawing a small loop around the real place', async () => {
    for (const { id, position: p } of hidden) {
      const loop = `${p.x - 3}.${p.y - 3}_${p.x + 3}.${p.y - 3}_${p.x + 3}.${p.y + 3}_${p.x - 3}.${p.y + 3}`;
      const { pins } = await homes.searchHomes({ loop });
      expect(pins.map((h) => h.id)).not.toContain(id);
    }
  });

  it('are sent only once a viewing is confirmed', async () => {
    const seed = hidden.find((h) => h.status === 'for_sale')!;
    const [day] = await visits.getSlots(seed.id);
    const asked = await visits.requestViewing(
      {
        slug: seed.id,
        startsAt: day!.times[0],
        name: 'Ada',
        email: 'ada@example.com'
      },
      visitor('hidden')
    );
    if (!asked.ok) throw new Error('Not requested');
    expect(sent[0]!.text).not.toContain(NUMBER);
    expect(JSON.stringify(await visits.viewingByToken(asked.token)))
      .not.toContain(NUMBER);
    const [row] = await db
      .select()
      .from(viewings)
      .where(eq(viewings.token, asked.token!));
    await visits.answerViewing(
      { id: row!.id, action: 'confirm' },
      'https://keystead.test'
    );
    expect(sent.at(-1)!.text).toContain(NUMBER);
    expect(JSON.stringify(await visits.viewingByToken(asked.token)))
      .toContain(NUMBER);
  });
});

describe('viewings', () => {
  const request = (startsAt: string, who: string, slug = 'dye-house-loft') =>
    visits.requestViewing(
      { slug, startsAt, name: who, email: `${who}@example.com` },
      visitor(who)
    );

  it('gives one time to one person, even when two ask at once', async () => {
    const [day] = await visits.getSlots('dye-house-loft');
    const time = day!.times[1]!;
    const answers = await Promise.all([
      request(time, 'ada'),
      request(time, 'ben'),
      // There is one agent, so another home at the same time clashes too.
      request(time, 'cleo', 'tern-close')
    ]);
    expect(answers.filter((a) => a.ok)).toHaveLength(1);
    const taken = await db
      .select()
      .from(viewings)
      .where(eq(viewings.startsAt, time));
    expect(taken).toHaveLength(1);
    // Whoever lost leaves nothing half-saved behind.
    const people = await db
      .select()
      .from(inquiries)
      .where(inArray(inquiries.name, ['ada', 'ben', 'cleo']));
    expect(people).toHaveLength(1);
    const again = await visits.getSlots('tern-close');
    expect(again.flatMap((d) => d.times)).not.toContain(time);
  });

  it('is enforced by the database itself', async () => {
    const [day] = await visits.getSlots('dye-house-loft');
    const time = day!.times.at(-1)!;
    await request(time, 'dora');
    const [first] = await db
      .select()
      .from(viewings)
      .where(eq(viewings.startsAt, time));
    await expect(
      db.insert(viewings).values({
        inquiryId: first!.inquiryId,
        listingId: first!.listingId,
        startsAt: time,
        token: 'another'
      })
    ).rejects.toThrow();
  });

  it('refuses times outside the hours, days off and the past', async () => {
    let sunday = addDays(today(), 7);
    while (weekday(sunday) !== 0) sunday = addDays(sunday, 1);
    const monday = addDays(sunday, 1);
    for (const time of [
      `${sunday}T11:00`,
      `${monday}T07:00`,
      `${monday}T10:10`,
      `${addDays(today(), -1)}T11:00`,
      `${addDays(today(), 60)}T11:00`
    ])
      expect((await request(time, 'ella')).ok).toBe(false);
    await owner.addDayOff({ date: monday, reason: '', listingId: null });
    await db.delete(counters);
    expect((await request(`${monday}T11:00`, 'ella')).ok).toBe(false);
  });

  it('frees the time when a viewing is declined, and sends one calendar entry per change', async () => {
    const days = await visits.getSlots('tern-close');
    const time = days[1]!.times[2]!;
    const asked = await request(time, 'finn', 'tern-close');
    if (!asked.ok) throw new Error('Not requested');
    const [row] = await db
      .select()
      .from(viewings)
      .where(eq(viewings.token, asked.token!));
    const to = addMinutes(days[2]!.times[0]!, 30);
    await visits.answerViewing(
      { id: row!.id, action: 'move', startsAt: to },
      'https://keystead.test'
    );
    expect(sent.at(-1)!.subject).toContain('New time');
    expect(
      (await visits.getSlots('tern-close')).flatMap((d) => d.times)
    ).toContain(time);
    await visits.answerViewing(
      { id: row!.id, action: 'decline', reply: 'Away <b>then</b>' },
      'https://keystead.test'
    );
    expect(sent.at(-1)!.html).not.toContain('<b>then');
    expect(
      (await visits.getSlots('tern-close')).flatMap((d) => d.times)
    ).toContain(to);
  });
});

describe('forms and email', () => {
  const person = {
    kind: 'contact',
    name: 'Gus',
    email: 'gus@example.com',
    message: 'Hello there'
  };
  const saved = () =>
    db.select().from(inquiries).where(eq(inquiries.name, 'Gus'));

  it('saves a message even when its email fails', async () => {
    mail.error = 'send_failed';
    expect((await visits.sendInquiry(person, visitor('gus'))).ok).toBe(true);
    const [row] = await saved();
    expect(row!.emailState).toBe('send failed');
    await owner.deletePerson('gus@example.com');
    expect(await saved()).toHaveLength(0);
  });

  it('pretends to accept what a bot fills in, and saves nothing', async () => {
    const answer = await visits.sendInquiry(
      { ...person, website: 'spam' },
      visitor('bot')
    );
    expect(answer.ok).toBe(true);
    expect(await saved()).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it('names every mistake', async () => {
    const answer = await visits.sendInquiry(
      { kind: 'contact', email: 'no' },
      visitor('x')
    );
    expect(answer.ok ? [] : Object.keys(answer.errors).sort()).toEqual([
      'email',
      'message',
      'name'
    ]);
  });

  it('limits one visitor and stores no address', async () => {
    const ip = '203.0.113.77';
    for (let i = 0; i < config.limits.formsPerHour; i++)
      expect((await visits.sendInquiry(person, visitor(ip))).ok).toBe(true);
    expect((await visits.sendInquiry(person, visitor(ip))).ok).toBe(false);
    expect((await visits.sendInquiry(person, visitor('else'))).ok).toBe(true);
    const stored = JSON.stringify([
      await db.select().from(counters),
      await db.select().from(meta),
      await saved()
    ]);
    expect(stored).not.toContain(ip);
    await owner.deletePerson('gus@example.com');
  });

  it('sends at most 200 emails a day, even all at once', async () => {
    const day = '2031-01-01';
    const taken = await Promise.all(
      Array.from({ length: 230 }, () => takeEmail(day))
    );
    expect(taken.filter(Boolean)).toHaveLength(200);
    expect(await takeEmail('2031-01-02')).toBe(true);
    await db.delete(emailDays);
  });

  it('counts a view once per visitor and day, and never for a draft', async () => {
    await countView('tern-close', '198.51.100.1');
    await countView('tern-close', '198.51.100.1');
    await countView('tern-close', '198.51.100.2');
    await countView(rows.find((r) => r.id === draft.id)!.slug, '198.51.100.1');
    const list = await owner.listListings();
    expect(list.find((l) => l.id === 'tern-close')!.views).toBe(2);
    expect(list.find((l) => l.id === draft.id)!.views).toBe(0);
  });

  it('deletes everything about a person', async () => {
    await visits.sendInquiry(person, visitor('gus2'));
    const [row] = await saved();
    await owner.addNote(row!.id, 'Private');
    await owner.deletePerson('GUS@example.com');
    expect(await saved()).toHaveLength(0);
    expect(
      await db.select().from(notes).where(eq(notes.inquiryId, row!.id))
    ).toHaveLength(0);
  });

  it('neutralizes formulas in the export', async () => {
    for (const bad of ['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', '\r=1'])
      expect(csvCell(bad).replace(/^"/, '')).toMatch(/^'/);
    await visits.sendInquiry(
      { ...person, name: '=HYPERLINK("http://x")' },
      visitor('csv')
    );
    const csv = peopleCsv(await owner.listPeople());
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
    await owner.deletePerson('gus@example.com');
  });
});
