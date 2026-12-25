import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Empties Keystead's own tables in the LOCAL database, so the next page view
// fills them again from `src/data/`. Sign-in and the published site are left
// alone.
const stateDir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const file = existsSync(stateDir)
  ? readdirSync(stateDir).find(
      (name) => name.endsWith('.sqlite') && name !== 'metadata.sqlite'
    )
  : undefined;
if (!file) {
  console.log('No local database yet. Open the preview once first.');
  process.exit(0);
}

const db = new DatabaseSync(join(stateDir, file));
db.exec('PRAGMA busy_timeout = 5000');
db.exec('BEGIN');
for (const table of [
  'notes',
  'viewings',
  'inquiries',
  'preview_links',
  'pictures',
  'viewing_hours',
  'days_off',
  'listing_views',
  'counters',
  'email_days',
  'listings',
  'neighborhoods',
  'meta'
])
  db.exec(`DELETE FROM ${table}`);
db.exec('COMMIT');
db.close();
console.log('Done. The next page view copies src/data/ in again.');
