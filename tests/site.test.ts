import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/d1';
import { migrate } from 'drizzle-orm/d1/migrator';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { config } from '~/config';
import { homes } from '~/data/homes';

// Asks the built site questions over HTTP, the way a stranger could.
// `pnpm test` builds it first.

const dist = 'dist/server';
const scripts = readdirSync(dist, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.js') && statSync(join(dist, f)).isFile())
  .map((path) => ({ path, contents: readFileSync(join(dist, path), 'utf8') }));

/** Every function the browser can call, as the build lists them. */
const functions = scripts.flatMap(({ contents }) =>
  [
    ...contents.matchAll(
      /id: "([0-9a-f]{64})",\s*name: "(\w+)",\s*filename: "([^"]+)"/g
    )
  ].map((m) => ({ id: m[1]!, name: m[2]!, file: m[3]! }))
);
const ownerFunctions = functions.filter(
  (f) => f.file.endsWith('owner.functions.ts') && f.name !== 'getOwnerSession'
);

const codes: { email: string; otp: string }[] = [];
const DRAFT = 'Unfinished house nobody may see';
const TOKEN = 'ab'.repeat(16);
const origin = 'https://keystead.test';
let mf: Miniflare;
let sql: (query: string, ...values: unknown[]) => Promise<unknown[]>;
let ownerCookie = '';

const get = (path: string, headers: Record<string, string> = {}) =>
  mf.dispatchFetch(`${origin}${path}`, { headers, redirect: 'manual' });
const page = async (path: string) => {
  const response = await get(path);
  expect(response.status, path).toBe(200);
  return response.text();
};
const auth = (path: string, body: object, headers = {}) =>
  mf.dispatchFetch(`${origin}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, ...headers },
    body: JSON.stringify(body)
  });
/** Calls a server function directly, without its page. */
async function call(
  { id }: { id: string },
  headers: Record<string, string> = {}
) {
  const send = (method: string) =>
    mf.dispatchFetch(`${origin}/_serverFn/${id}`, {
      method,
      headers: {
        'x-tsr-serverfn': 'true',
        'sec-fetch-site': 'same-origin',
        origin,
        ...headers
      }
    });
  const first = await send('GET');
  return first.status === 405 ? send('POST') : first;
}
/** All rows of all tables that hold the agent's data. */
const contents = async () =>
  JSON.stringify(
    await Promise.all(
      ['listings', 'neighborhoods', 'inquiries', 'viewings', 'notes', 'pictures', 'preview_links', 'viewing_hours', 'days_off', 'email_days', 'listing_views', 'counters'].map(
        (table) => sql(`select * from ${table}`)
      )
    )
  );

beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: 'site',
          compatibilityDate: '2026-04-27',
          compatibilityFlags: ['nodejs_compat'],
          modulesRoot: dist,
          modules: [
            ...scripts.filter((s) => s.path === 'index.js'),
            ...scripts.filter((s) => s.path !== 'index.js')
          ].map((s) => ({ type: 'ESModule' as const, ...s, path: join(dist, s.path) })),
          bindings: {
            BETTER_AUTH_URL: '',
            BETTER_AUTH_SECRET: 'only-for-tests-only-for-tests-only',
            AUTH_EMAIL_URL: 'https://codes.test/'
          },
          d1Databases: { DB: 'test' },
          serviceBindings: {
            STORAGE: { name: 'services', entrypoint: 'Storage' },
            EMAIL: { name: 'services', entrypoint: 'Email' }
          },
          outboundService: async (request) => {
            codes.push((await request.json()) as (typeof codes)[number]);
            return new Response('ok');
          }
        },
        {
          name: 'services',
          compatibilityDate: '2026-04-27',
          modules: true,
          script: `
            import { WorkerEntrypoint } from 'cloudflare:workers';
            export class Storage extends WorkerEntrypoint {
              get() { return { body: new Response('pixels').body, size: 6 }; }
              delete() {}
            }
            export class Email extends WorkerEntrypoint {
              send() { return { data: { id: '1' }, error: null }; }
            }
            export default { fetch: () => new Response() }`
        }
      ]
    })
  );
  const d1 = await mf.getD1Database('DB', 'site');
  await migrate(drizzle(d1 as never), { migrationsFolder: 'drizzle' });
  sql = async (query, ...values) =>
    (
      await d1
        .prepare(query)
        .bind(...values)
        .all()
    ).results;
  await page('/');
  // House numbers nothing else on a page could contain.
  await sql(`update listings set number = 'Secret 4417' where hide_address = 1`);
  // A complete draft, one click away from being published.
  await sql(
    `insert into pictures (id, listing_id, source, base, content_type, w, h, widths, ready, created_at)
     select 'draft-picture', 'tern-close', 'storage', 'homes/draft-x', 'image/webp', 1600, 1067, '[480]', 1, 0`
  );
  await sql(
    `update listings set status = 'draft', title = ?, pictures = '[{"id":"draft-picture","alt":"${DRAFT}"}]' where id = 'tern-close'`,
    DRAFT
  );
  const hash = Buffer.from(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(TOKEN))
  ).toString('hex');
  await sql(
    `insert into preview_links (id, listing_id, token_hash, created_at) values ('link', 'tern-close', ?, 0)`,
    hash
  );
}, 60_000);
afterAll(() => mf?.dispose());

const PUBLIC = [
  '/',
  '/homes',
  '/homes?area=sandmartin-bay&beds=2',
  '/homes?loop=640.490_700.490_700.550_640.550',
  '/homes?show=map',
  '/neighborhoods',
  '/neighborhoods/sandmartin-bay',
  '/neighborhoods/upper-fallow',
  '/homes/pebble-road',
  '/homes/pebble-road/sheet',
  '/saved?homes=tern-close,pebble-road',
  '/compare?homes=tern-close,pebble-road',
  '/selling',
  '/about',
  '/contact',
  '/sitemap.xml',
  '/robots.txt'
];

describe('drafts', () => {
  it('never appear in pages, their data, or the sitemap', async () => {
    for (const path of PUBLIC) {
      const html = await page(path);
      expect(html, path).not.toContain(DRAFT);
      expect(html, path).not.toContain('draft-picture');
      if (!path.includes('tern-close'))
        expect(html, path).not.toContain('tern-close');
    }
  });
  it('have no page, sheet, share image or picture of their own', async () => {
    for (const path of [
      '/homes/tern-close',
      '/homes/tern-close/sheet',
      '/share-image/tern-close',
      '/media/draft-picture?w=480'
    ]) {
      const response = await get(path);
      expect(response.status, path).toBe(404);
      expect(await response.text(), path).not.toContain(DRAFT);
    }
  });
  it('open with a private link, which can be switched off', async () => {
    const shown = await get(`/preview/${TOKEN}`);
    expect(shown.status).toBe(200);
    const html = await shown.text();
    expect(html).toContain(DRAFT);
    expect(html).toMatch(/<meta name="robots" content="noindex/);
    const picture = `/media/draft-picture?w=480&t=${TOKEN}`;
    expect((await get(picture)).status).toBe(200);
    await sql(`update preview_links set revoked_at = 1`);
    expect((await get(`/preview/${TOKEN}`)).status).toBe(404);
    expect((await get(picture)).status).toBe(404);
    expect((await get(`/preview/${'cd'.repeat(16)}`)).status).toBe(404);
  });
});

describe('hidden addresses', () => {
  it('stay out of the page, its data, structured data and the sheet', async () => {
    for (const home of homes.filter((h) => h.hideAddress)) {
      for (const path of [
        `/homes/${home.id}`,
        `/homes/${home.id}/sheet`,
        `/compare?homes=${home.id}`,
        `/homes?area=${home.neighborhood}`
      ]) {
        const html = await page(path);
        expect(html, path).not.toContain('Secret 4417');
        expect(html, path).not.toContain(home.postcode);
        expect(html, path).not.toMatch(
          new RegExp(`x:${home.position.x},y:${home.position.y}\\b`)
        );
      }
      const [, data] = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(
        await page(`/homes/${home.id}`)
      )!;
      expect(data).toContain(home.street);
      expect(data).not.toContain('geo');
    }
  });
  it('are shown for homes that don’t hide them', async () => {
    expect(await page('/homes/dye-house-loft')).toContain('loft 8');
  });
});

describe('the sitemap', () => {
  it('follows status', async () => {
    const xml = await page('/sitemap.xml');
    expect(xml).toContain('/homes/pebble-road<');
    for (const home of homes.filter((h) => ['sold', 'let'].includes(h.status)))
      expect(xml).not.toContain(`/homes/${home.id}<`);
    expect(xml).not.toMatch(/dashboard|demo|preview|viewing\//);
  });
});

describe('the dashboard', () => {
  const pages = [
    '/dashboard',
    '/dashboard/people',
    '/dashboard/viewings',
    '/dashboard/guides',
    '/dashboard/homes/tern-close',
    '/dashboard/homes/tern-close/preview'
  ];
  const blocked = async (cookie = '') => {
    for (const path of pages) {
      const response = await get(path, { cookie });
      expect([302, 307], path).toContain(response.status);
      expect(response.headers.get('location'), path).toContain('/sign-in');
      expect(await response.text(), path).not.toContain(DRAFT);
    }
    expect(ownerFunctions.length).toBeGreaterThan(25);
    for (const fn of ownerFunctions) {
      const response = await call(fn, { cookie });
      const text = await response.text();
      expect(response.status, fn.name).toBe(401);
      expect(text, fn.name).toContain('Unauthorized');
      expect(text, fn.name).not.toContain(DRAFT);
    }
  };

  it('is closed to visitors, page by page and function by function', async () => {
    const before = await contents();
    await blocked();
    expect(await contents()).toBe(before);
  });

  it('has no sign-up', async () => {
    expect((await get('/sign-up')).status).toBe(404);
    const response = await auth('sign-up/email', {
      email: 'x@example.com',
      password: 'long enough password',
      name: 'X'
    });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(await sql('select * from user')).toHaveLength(0);
  });

  it('sends codes only to owners, and tells nobody the difference', async () => {
    const ask = (email: string) =>
      auth('email-otp/send-verification-otp', { email, type: 'sign-in' });
    const stranger = await ask('stranger@example.com');
    const owner = await ask(config.ownerEmails[0]!);
    expect(stranger.status).toBe(owner.status);
    expect(await stranger.text()).toBe(await owner.text());
    expect(codes.map((c) => c.email)).toEqual([config.ownerEmails[0]]);

    const signedIn = await auth('sign-in/email-otp', codes[0]!);
    expect(signedIn.status).toBe(200);
    ownerCookie = signedIn.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    const dashboard = await get('/dashboard', { cookie: ownerCookie });
    expect(dashboard.status).toBe(200);
    expect(await dashboard.text()).toContain(DRAFT);
    const picture = await get('/media/draft-picture', { cookie: ownerCookie });
    expect(picture.status).toBe(200);
  });

  it('ignores the owner’s cookie on changes sent by another site', async () => {
    const before = await contents();
    const create = ownerFunctions.find((f) => f.name === 'createHome')!;
    const response = await call(create, {
      cookie: ownerCookie,
      'sec-fetch-site': 'cross-site',
      origin: 'https://evil.example'
    });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(await contents()).toBe(before);
  });

  it('closes to someone signed in who is not on the list', async () => {
    const before = await contents();
    await sql(`update user set email = 'former@example.com'`);
    await blocked(ownerCookie);
    expect((await get('/media/draft-picture', { cookie: ownerCookie })).status)
      .toBe(404);
    expect(await contents()).toBe(before);
  });
});

describe('/demo', () => {
  it('shows the dashboard without reading or writing the real one', async () => {
    const before = await contents();
    for (const path of [
      '/demo',
      '/demo/people',
      '/demo/viewings',
      '/demo/guides',
      '/demo/homes/fallow-farmhouse'
    ]) {
      const html = await page(path);
      expect(html, path).toMatch(/<meta name="robots" content="noindex/);
      expect(html, path).not.toContain(DRAFT);
      for (const home of homes.filter((h) => h.hideAddress))
        expect(html, path).not.toContain(home.postcode);
    }
    expect(await contents()).toBe(before);
  });
  it('has only functions that read', async () => {
    const demo = functions.filter((f) => f.file.endsWith('demo.functions.ts'));
    expect(demo.length).toBeGreaterThan(3);
    for (const { id, name } of demo) {
      const response = await mf.dispatchFetch(`${origin}/_serverFn/${id}`, {
        method: 'POST',
        headers: { 'x-tsr-serverfn': 'true', 'sec-fetch-site': 'same-origin' }
      });
      expect(response.status, name).toBe(405);
    }
    // Nothing the demo runs on the server can reach the database.
    const seen = new Set<string>();
    const follow = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const [, path] of readFileSync(file, 'utf8').matchAll(
        /^(?:import|export) (?!type)[^;]*?from '((?:~|\.)[^']+)'/gm
      ))
        follow(
          path!.startsWith('~')
            ? `src${path!.slice(1)}.ts`
            : join(file, '..', `${path}.ts`)
        );
    };
    follow('src/server/demo.ts');
    expect([...seen].filter((f) => /src\/(db|server)/.test(f)).sort()).toEqual([
      'src/server/demo.ts',
      'src/server/sample.ts'
    ]);
  });
});
