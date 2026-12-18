import { defineConfig } from '@playwright/test';
import { loadEnvConfig } from '@next/env';

loadEnvConfig(process.cwd());

const port = Number(process.env.E2E_PORT ?? 3100);

/** Runs against the production build: `npm run build` first, then `npm run test:e2e`. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 2,
  reporter: [['list']],
  outputDir: 'test-results',
  use: { baseURL: `http://localhost:${port}` },
  webServer: { command: `npm run start -- -p ${port}`, url: `http://localhost:${port}/robots.txt`, reuseExistingServer: true, timeout: 60_000 },
});
