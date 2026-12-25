import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
  primaryKey
} from 'drizzle-orm/sqlite-core';
import type {
  Cost,
  Deal,
  Energy,
  Feature,
  GuideFact,
  HomeInput,
  HomeType,
  InquiryKind,
  Nearby,
  Picture,
  PictureRef,
  Plan,
  Stage,
  Status,
  ViewingStatus
} from '~/lib/types';

// Better Auth tables. After adding an auth plugin, run
// `pnpm run auth:generate --yes`, copy only its new tables and columns from the
// generated `auth-schema.ts` into this section, then delete that file.

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' })
    .notNull()
    .default(false),
  image: text('image'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  role: text('role'),
  banned: integer('banned', { mode: 'boolean' }).default(false),
  banReason: text('ban_reason'),
  banExpires: integer('ban_expires', { mode: 'timestamp' })
});

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  impersonatedBy: text('impersonated_by')
});

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: integer('access_token_expires_at', {
    mode: 'timestamp'
  }),
  refreshTokenExpiresAt: integer('refresh_token_expires_at', {
    mode: 'timestamp'
  }),
  scope: text('scope'),
  password: text('password'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull()
});

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  )
});

// Keystead tables.

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const now = (name: string) =>
  integer(name, { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date());

export const neighborhoods = sqliteTable('neighborhoods', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  hasGuide: integer('has_guide', { mode: 'boolean' }).notNull().default(false),
  summary: text('summary').notNull().default(''),
  body: text('body', { mode: 'json' }).$type<string[]>().notNull(),
  facts: text('facts', { mode: 'json' }).$type<GuideFact[]>().notNull(),
  goodFor: text('good_for').notNull().default(''),
  thinkTwice: text('think_twice').notNull().default(''),
  pictures: text('pictures', { mode: 'json' }).$type<Picture[]>().notNull(),
  sort: integer('sort').notNull().default(0)
});

export const listings = sqliteTable(
  'listings',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    status: text('status').$type<Status>().notNull().default('draft'),
    deal: text('deal').$type<Deal>().notNull().default('sale'),
    type: text('type').$type<HomeType>().notNull().default('apartment'),
    title: text('title').notNull().default(''),
    summary: text('summary').notNull().default(''),
    description: text('description').notNull().default(''),
    price: integer('price'),
    street: text('street').notNull().default(''),
    number: text('number').notNull().default(''),
    postcode: text('postcode').notNull().default(''),
    hideAddress: integer('hide_address', { mode: 'boolean' })
      .notNull()
      .default(false),
    // The exact position. Only owner code reads these.
    x: real('x'),
    y: real('y'),
    // The position visitors see and searches test: exact, or moved once and
    // stored, so repeated requests can't be averaged back to the real one.
    publicX: real('public_x'),
    publicY: real('public_y'),
    neighborhoodId: text('neighborhood_id').references(() => neighborhoods.id),
    bedrooms: integer('bedrooms'),
    bathrooms: integer('bathrooms'),
    area: real('area'),
    plotArea: real('plot_area'),
    yearBuilt: integer('year_built'),
    level: text('level').notNull().default(''),
    energy: text('energy').$type<Energy>(),
    availableFrom: text('available_from').notNull().default(''),
    features: text('features', { mode: 'json' }).$type<Feature[]>().notNull(),
    costs: text('costs', { mode: 'json' }).$type<Cost[]>().notNull(),
    nearby: text('nearby', { mode: 'json' }).$type<Nearby[]>().notNull(),
    plan: text('plan', { mode: 'json' }).$type<Plan>().notNull(),
    // The published order. A picture that isn't listed here stays private.
    pictures: text('pictures', { mode: 'json' }).$type<PictureRef[]>().notNull(),
    featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
    // Unpublished edits to a home that is already public.
    changes: text('changes', { mode: 'json' }).$type<HomeInput>(),
    shareImage: text('share_image'),
    // What the share image shows; it is only used while this still matches.
    shareSignature: text('share_signature'),
    publishedAt: integer('published_at', { mode: 'timestamp_ms' }),
    closedAt: integer('closed_at', { mode: 'timestamp_ms' }),
    createdAt: now('created_at'),
    updatedAt: now('updated_at')
  },
  (t) => [
    index('listings_status_idx').on(t.status, t.publishedAt),
    index('listings_neighborhood_idx').on(t.neighborhoodId)
  ]
);

export const pictures = sqliteTable(
  'pictures',
  {
    id: id(),
    listingId: text('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    // `repo` pictures ship with the site; `storage` ones are private files.
    source: text('source').$type<'repo' | 'storage'>().notNull(),
    // A path under /photos, or the key prefix in Storage.
    base: text('base').notNull(),
    contentType: text('content_type').notNull().default('image/webp'),
    w: integer('w').notNull(),
    h: integer('h').notNull(),
    widths: text('widths', { mode: 'json' }).$type<number[]>().notNull(),
    // Uploads that haven't finished yet, by width.
    uploads: text('uploads', { mode: 'json' }).$type<Record<string, string>>(),
    ready: integer('ready', { mode: 'boolean' }).notNull().default(false),
    createdAt: now('created_at')
  },
  (t) => [index('pictures_listing_idx').on(t.listingId)]
);

export const previewLinks = sqliteTable(
  'preview_links',
  {
    id: id(),
    listingId: text('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    // SHA-256 of the token; the link itself is shown once.
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: now('created_at'),
    revokedAt: integer('revoked_at', { mode: 'timestamp_ms' })
  },
  (t) => [index('preview_links_listing_idx').on(t.listingId)]
);

export const inquiries = sqliteTable(
  'inquiries',
  {
    id: id(),
    listingId: text('listing_id').references(() => listings.id, {
      onDelete: 'set null'
    }),
    kind: text('kind').$type<InquiryKind>().notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull().default(''),
    message: text('message').notNull().default(''),
    details: text('details', { mode: 'json' })
      .$type<Record<string, string>>()
      .notNull(),
    stage: text('stage').$type<Stage>().notNull().default('new'),
    nextStep: text('next_step').notNull().default(''),
    nextStepOn: text('next_step_on').notNull().default(''),
    // `sent`, or why the last email to this person was not sent.
    emailState: text('email_state').notNull().default(''),
    createdAt: now('created_at')
  },
  (t) => [
    index('inquiries_email_idx').on(t.email),
    index('inquiries_listing_idx').on(t.listingId)
  ]
);

export const viewings = sqliteTable(
  'viewings',
  {
    id: id(),
    inquiryId: text('inquiry_id')
      .notNull()
      .references(() => inquiries.id, { onDelete: 'cascade' }),
    listingId: text('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    // Local wall time in the city, like `2026-05-04T10:30`.
    startsAt: text('starts_at').notNull(),
    status: text('status')
      .$type<ViewingStatus>()
      .notNull()
      .default('requested'),
    reply: text('reply').notNull().default(''),
    // For the private link in the visitor's email.
    token: text('token').notNull().unique(),
    sequence: integer('sequence').notNull().default(0),
    createdAt: now('created_at')
  },
  (t) => [
    // One agent, one place at a time: two people can't hold the same slot.
    uniqueIndex('viewings_slot_idx')
      .on(t.startsAt)
      .where(sql`status in ('requested', 'confirmed')`),
    index('viewings_inquiry_idx').on(t.inquiryId)
  ]
);

export const notes = sqliteTable(
  'notes',
  {
    id: id(),
    inquiryId: text('inquiry_id')
      .notNull()
      .references(() => inquiries.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    createdAt: now('created_at')
  },
  (t) => [index('notes_inquiry_idx').on(t.inquiryId)]
);

// `listingId` empty means every home without hours of its own.
export const viewingHours = sqliteTable('viewing_hours', {
  id: id(),
  listingId: text('listing_id').references(() => listings.id, {
    onDelete: 'cascade'
  }),
  weekday: integer('weekday').notNull(),
  from: text('from_time').notNull(),
  to: text('to_time').notNull()
});

export const daysOff = sqliteTable('days_off', {
  id: id(),
  listingId: text('listing_id').references(() => listings.id, {
    onDelete: 'cascade'
  }),
  date: text('date').notNull(),
  reason: text('reason').notNull().default('')
});

export const listingViews = sqliteTable(
  'listing_views',
  {
    listingId: text('listing_id')
      .notNull()
      .references(() => listings.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    count: integer('count').notNull().default(0)
  },
  (t) => [primaryKey({ columns: [t.listingId, t.day] })]
);

// Counters that expire: form limits and one-view-per-day marks. Keys are
// hashed with a random salt that is thrown away after a day.
export const counters = sqliteTable(
  'counters',
  {
    key: text('key').primaryKey(),
    count: integer('count').notNull().default(0),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull()
  },
  (t) => [index('counters_expires_idx').on(t.expiresAt)]
);

export const emailDays = sqliteTable('email_days', {
  day: text('day').primaryKey(),
  count: integer('count').notNull().default(0)
});

export const meta = sqliteTable('meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull()
});
