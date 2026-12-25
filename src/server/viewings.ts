import { and, eq, gte, inArray, isNull, or } from 'drizzle-orm';
import { config } from '~/config';
import { db } from '~/db';
import {
  daysOff,
  inquiries,
  listings,
  viewingHours,
  viewings
} from '~/db/schema';
import {
  asRecord,
  isBot,
  readPerson,
  readText,
  tooMany,
  type FormResult
} from '~/lib/forms';
import { formatAddress, formatWall } from '~/lib/format';
import { openSlots, type SlotDay } from '~/lib/slots';
import { addMinutes, fromWall, today } from '~/lib/time';
import type { InquiryKind } from '~/lib/types';
import { isToken, randomToken } from './crypto';
import { CLOSED, OPEN } from './homes';
import { mailPerson, mails, sendMail } from './mail';
import { formAllowed } from './visitors';

const isWall = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value);

export async function slotsFor(
  listingId: string,
  now = new Date()
): Promise<SlotDay[]> {
  const mine = or(
    isNull(viewingHours.listingId),
    eq(viewingHours.listingId, listingId)
  );
  const [hours, off, taken] = await Promise.all([
    db.select().from(viewingHours).where(mine),
    db
      .select()
      .from(daysOff)
      .where(or(isNull(daysOff.listingId), eq(daysOff.listingId, listingId))),
    db
      .select({ startsAt: viewings.startsAt })
      .from(viewings)
      .where(
        and(
          inArray(viewings.status, ['requested', 'confirmed']),
          gte(viewings.startsAt, today(now))
        )
      )
  ]);
  return openSlots({
    listingId,
    hours,
    daysOff: off,
    taken: taken.map((t) => t.startsAt),
    now
  });
}

async function openListing(slug: unknown) {
  if (typeof slug !== 'string') return null;
  const [row] = await db
    .select()
    .from(listings)
    .where(and(eq(listings.slug, slug), inArray(listings.status, OPEN)));
  return row ?? null;
}

export const getSlots = async (slug: string) => {
  const home = await openListing(slug);
  return home ? slotsFor(home.id) : [];
};

const isTaken = (error: unknown): boolean => {
  for (let e = error; e instanceof Error; e = e.cause)
    if (/UNIQUE constraint failed/i.test(e.message)) return true;
  return false;
};

type Visitor = { address: string; origin: string };

export async function requestViewing(
  input: unknown,
  { address, origin }: Visitor
): Promise<FormResult<{ token: string | null; startsAt: string }>> {
  const raw = asRecord(input);
  if (isBot(raw))
    return { ok: true, token: null, startsAt: String(raw.startsAt ?? '') };
  const { person, errors } = readPerson(raw, false);
  const home = await openListing(raw.slug);
  if (!home) errors.form = 'This home is no longer open for viewings.';
  if (!isWall(raw.startsAt)) errors.startsAt = 'Please pick a time.';
  if (Object.keys(errors).length || !home || !isWall(raw.startsAt))
    return { ok: false, errors };
  if (!(await formAllowed(address))) return tooMany;

  const { startsAt } = raw;
  const gone = {
    ok: false as const,
    errors: {
      startsAt: 'Someone has just taken that time. Please pick another.'
    }
  };
  const open = await slotsFor(home.id);
  if (!open.some((day) => day.times.includes(startsAt))) return gone;

  const inquiryId = crypto.randomUUID();
  const token = randomToken();
  try {
    // Both or neither. The unique index on the time decides who was first.
    await db.batch([
      db.insert(inquiries).values({
        id: inquiryId,
        listingId: home.id,
        kind: 'viewing',
        ...person,
        details: {},
        stage: 'new'
      }),
      db.insert(viewings).values({
        inquiryId,
        listingId: home.id,
        startsAt,
        token
      })
    ]);
  } catch (error) {
    if (isTaken(error)) return gone;
    throw error;
  }

  await mailPerson(
    inquiryId,
    person.email,
    mails.viewingRequested({
      name: person.name,
      home: home.title,
      address: home.hideAddress
        ? `${home.street}. I’ll send the exact address when I confirm.`
        : formatAddress(home.street, home.number),
      startsAt,
      url: `${origin}/viewing/${token}`
    })
  );
  await sendMail(
    config.notifyEmail,
    mails.agentNotice({
      what: 'Viewing request',
      ...person,
      facts: [
        ['Home', home.title],
        ['When', formatWall(startsAt)]
      ],
      url: `${origin}/dashboard/people?open=${inquiryId}`
    })
  );
  return { ok: true, token, startsAt };
}

const KINDS: Record<Exclude<InquiryKind, 'viewing'>, string> = {
  message: 'Question about a home',
  valuation: 'Valuation request',
  contact: 'Message'
};

export async function sendInquiry(
  input: unknown,
  { address, origin }: Visitor
): Promise<FormResult> {
  const raw = asRecord(input);
  if (isBot(raw)) return { ok: true };
  const kind =
    raw.kind === 'message' || raw.kind === 'valuation' ? raw.kind : 'contact';
  const { person, errors } = readPerson(raw, kind !== 'valuation');
  const details: Record<string, string> = {};
  if (kind === 'valuation') {
    details.Address = readText(raw.address, 200);
    details.Type = readText(raw.homeType, 40);
    details.Size = readText(raw.size, 40);
    details.When = readText(raw.when, 60);
    if (details.Address.length < 5)
      errors.address = 'Where is the home? Street and number are enough.';
  }
  const [home] =
    kind === 'message' && typeof raw.slug === 'string'
      ? await db
          .select({ id: listings.id, title: listings.title })
          .from(listings)
          .where(
            and(
              eq(listings.slug, raw.slug),
              inArray(listings.status, [...OPEN, ...CLOSED])
            )
          )
      : [];
  if (kind === 'message' && !home) errors.form = 'This home is not listed.';
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!(await formAllowed(address))) return tooMany;

  const id = crypto.randomUUID();
  await db.insert(inquiries).values({
    id,
    listingId: home?.id ?? null,
    kind,
    ...person,
    details
  });
  await mailPerson(
    id,
    person.email,
    mails.messageReceived({
      name: person.name,
      about: home
        ? `message about ${home.title}`
        : kind === 'valuation'
          ? 'valuation request'
          : 'message'
    })
  );
  await sendMail(
    config.notifyEmail,
    mails.agentNotice({
      what: KINDS[kind],
      ...person,
      facts: [
        ...(home ? ([['Home', home.title]] as [string, string][]) : []),
        ...Object.entries(details).filter(([, value]) => value)
      ],
      url: `${origin}/dashboard/people?open=${id}`
    })
  );
  return { ok: true };
}

/** What the private link in an email shows. */
export async function viewingByToken(token: unknown) {
  if (!isToken(token)) return null;
  const [row] = await db
    .select({ viewing: viewings, person: inquiries, home: listings })
    .from(viewings)
    .innerJoin(inquiries, eq(inquiries.id, viewings.inquiryId))
    .innerJoin(listings, eq(listings.id, viewings.listingId))
    .where(eq(viewings.token, token));
  if (!row) return null;
  const { viewing, person, home } = row;
  // The exact address is given out once the viewing is confirmed.
  const exact = !home.hideAddress || viewing.status === 'confirmed';
  return {
    id: viewing.id,
    status: viewing.status,
    startsAt: viewing.startsAt,
    reply: viewing.reply,
    sequence: viewing.sequence,
    name: person.name,
    home: {
      title: home.title,
      slug: home.status === 'draft' ? null : home.slug
    },
    address: exact ? formatAddress(home.street, home.number) : home.street,
    addressPending: !exact
  };
}

const icsText = (value: string) =>
  value.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const icsTime = (date: Date) =>
  date.toISOString().replace(/[-:]|\.\d{3}/g, '');
/** Calendar lines are at most 75 bytes; longer ones continue after a space. */
function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 73) {
      out.push(current);
      current = '';
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  return [...out, current].join('\r\n ');
}

export function toIcs(
  v: NonNullable<Awaited<ReturnType<typeof viewingByToken>>>,
  url: string,
  now = new Date()
): string {
  const end = addMinutes(v.startsAt, config.limits.slotMinutes);
  return `${[
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${icsText(config.brand.name)}//Viewings//EN`,
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${v.id}@viewings`,
    `SEQUENCE:${v.sequence}`,
    `DTSTAMP:${icsTime(now)}`,
    `DTSTART:${icsTime(fromWall(v.startsAt))}`,
    `DTEND:${icsTime(fromWall(end))}`,
    `SUMMARY:${icsText(`Viewing: ${v.home.title}`)}`,
    `LOCATION:${icsText(`${v.address}, ${config.city}`)}`,
    `DESCRIPTION:${icsText(`With ${config.agent.name}, ${config.agent.phone}\n${url}`)}`,
    `STATUS:${v.status === 'confirmed' ? 'CONFIRMED' : v.status === 'declined' ? 'CANCELLED' : 'TENTATIVE'}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ]
    .map(fold)
    .join('\r\n')}\r\n`;
}

/** Confirm, move or decline. Only owner code calls this. */
export async function answerViewing(
  input: {
    id: string;
    action: 'confirm' | 'move' | 'decline';
    startsAt?: string;
    reply?: string;
  },
  origin: string
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const [row] = await db
    .select({ viewing: viewings, person: inquiries, home: listings })
    .from(viewings)
    .innerJoin(inquiries, eq(inquiries.id, viewings.inquiryId))
    .innerJoin(listings, eq(listings.id, viewings.listingId))
    .where(eq(viewings.id, input.id));
  if (!row) return { ok: false, error: 'This viewing no longer exists.' };
  const { viewing, person, home } = row;
  const reply = readText(input.reply, 1000);
  const startsAt = input.action === 'move' ? input.startsAt : viewing.startsAt;
  if (!isWall(startsAt)) return { ok: false, error: 'Pick a new time.' };
  if (input.action === 'move' && startsAt === viewing.startsAt)
    return { ok: false, error: 'That is the time it already has.' };
  try {
    await db.batch([
      db
        .update(viewings)
        .set({
          status: input.action === 'decline' ? 'declined' : 'confirmed',
          startsAt,
          reply,
          sequence: viewing.sequence + 1
        })
        .where(eq(viewings.id, viewing.id)),
      db
        .update(inquiries)
        .set({ stage: input.action === 'decline' ? 'talking' : 'viewing' })
        .where(eq(inquiries.id, person.id))
    ]);
  } catch (error) {
    if (isTaken(error))
      return { ok: false, error: 'You already have a viewing at that time.' };
    throw error;
  }
  const shared = {
    name: person.name,
    home: home.title,
    address: `${formatAddress(home.street, home.number)}, ${config.city}`,
    startsAt,
    url: `${origin}/viewing/${viewing.token}`,
    reply
  };
  const email = await mailPerson(
    person.id,
    person.email,
    input.action === 'confirm'
      ? mails.viewingConfirmed(shared)
      : input.action === 'move'
        ? mails.viewingMoved({ ...shared, from: viewing.startsAt })
        : mails.viewingDeclined({
            ...shared,
            again: `${origin}/homes/${home.slug}#viewing`
          })
  );
  return { ok: true, email };
}
