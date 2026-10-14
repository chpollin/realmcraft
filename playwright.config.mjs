import { defineConfig, devices } from '@playwright/test';

// The installed Chrome, since the bundled Chromium is rarely the build the lock pins.
// PLAYWRIGHT_CHANNEL overrides it, an empty value selects the bundled Chromium.
const channel = process.env.PLAYWRIGHT_CHANNEL ?? 'chrome';
const browser = {
  ...devices['Desktop Chrome'],
  ...(channel ? { channel } : {}),
};

// No webServer: every spec starts its own serve.mjs on a temporary
// REALMCRAFT_ROOT (tests/lib/server.mjs), so no run reads the live campaigns.
// Unit tests (node:test) live under tests/unit as *.test.js and are run separately.
export default defineConfig({
  testMatch: '**/*.spec.{js,mjs}',
  // The specs time out under the load of a default worker count on a many-core machine.
  workers: 4,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    { name: 'e2e', testDir: './tests/e2e', use: browser },
  ],
});
