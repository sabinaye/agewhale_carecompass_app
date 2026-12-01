import { defineConfig, devices } from '@playwright/test';

// Runs against the single-file build (npm run build) opened from disk: no server needed.
// WebKit is included because Safari positions sticky bars differently from Chrome.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  reporter: [['list']],
});
