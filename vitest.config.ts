import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '~': path('./src'),
      // The server code runs against a real, empty D1 database in memory.
      'cloudflare:workers': path('./tests/support/cloudflare.ts')
    }
  },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 60_000 }
});
