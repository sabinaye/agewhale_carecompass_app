import { defineConfig } from '@playwright/test';

// Runs against the single-file build (npm run build) opened from disk: no server needed.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  reporter: [['list']],
});
