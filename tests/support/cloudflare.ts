import { drizzle } from 'drizzle-orm/d1';
import { migrate } from 'drizzle-orm/d1/migrator';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';

// Stands in for `cloudflare:workers`: a real D1 database in memory, and plain
// objects for Storage and Email that remember what they were asked to do.
export const miniflare = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: 'export default { fetch: () => new Response() }',
    d1Databases: ['DB']
  })
);
const DB = await miniflare.getD1Database('DB');
await migrate(drizzle(DB as never), { migrationsFolder: 'drizzle' });

export const files = new Map<string, number>();
const uploads = new Map<string, { key: string; size: number }>();
export const sent: { to: string; subject: string; text: string; html: string }[] = [];
export const mail = { error: null as string | null };

export const env = {
  DB,
  STORAGE: {
    async createUpload(file: { key: string; size: number }) {
      const id = crypto.randomUUID();
      uploads.set(id, file);
      return { id, url: `https://storage.test/${id}`, headers: {} };
    },
    async completeUpload(id: string) {
      const file = uploads.get(id)!;
      files.set(file.key, file.size);
      return file;
    },
    async get(key: string) {
      const size = files.get(key);
      return size ? { body: 'x'.repeat(size), size } : null;
    },
    async delete(keys: string[]) {
      for (const key of keys) files.delete(key);
    }
  },
  EMAIL: {
    async send(message: (typeof sent)[number]) {
      if (mail.error)
        return { data: null, error: { code: mail.error, message: 'Test' } };
      sent.push(message);
      return { data: { id: String(sent.length) }, error: null };
    }
  }
};
