import { defineConfig, devices } from '@playwright/test';

const builtSite = 'http://localhost:4173';
const devServer = 'http://localhost:3000';
const signedIn =
  /admin-(layout|drafts|guests|aso-ebi|money|calculations|board|board-money|moderation|content|photos|games|settings|publish|activity|dashboard|danger|accessibility)\.spec\.ts/;

// The dev server sends each admin page as hundreds of small files, so more browsers at once make
// every test slower.
const adminWorkers = 1;

const desktop = { ...devices['Desktop Chrome'], channel: 'chrome' };
/** Only splash.spec.ts sees the splash. For every other test it would lie over the page. */
const welcomed = {
  cookies: [],
  origins: [{ origin: builtSite, localStorage: [{ name: 'oo27-welcomed', value: '1' }] }],
};
const phone = { ...devices['Pixel 7'], channel: 'chrome' };

// Most tests run against the built site, so run `pnpm build` first. Tests that need a signed-in
// admin run on the dev server, because a build never accepts the local sign-in.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // A page can't fake answers to requests that go through a service worker. offline.spec.ts allows it.
  use: { trace: 'on-first-retry', serviceWorkers: 'block' },
  projects: [
    {
      name: 'desktop',
      testIgnore: signedIn,
      use: { ...desktop, baseURL: builtSite, storageState: welcomed },
    },
    {
      name: 'phone',
      testIgnore: signedIn,
      use: { ...phone, baseURL: builtSite, storageState: welcomed },
    },
    {
      name: 'admin warm-up',
      testMatch: /admin\.setup\.ts/,
      use: { ...desktop, baseURL: devServer },
    },
    {
      name: 'admin desktop',
      workers: adminWorkers,
      testMatch: signedIn,
      dependencies: ['admin warm-up'],
      use: { ...desktop, baseURL: devServer },
    },
    {
      name: 'admin phone',
      workers: adminWorkers,
      testMatch: signedIn,
      dependencies: ['admin warm-up'],
      use: { ...phone, baseURL: devServer },
    },
  ],
  webServer: [
    { command: 'pnpm preview', url: builtSite, reuseExistingServer: !process.env.CI },
    {
      // `cf dev` keeps its server alive when Playwright stops it, so start Vite directly.
      command:
        'test -f .dev.vars || cp .dev.vars.example .dev.vars; exec pnpm exec vite dev --port 3000',
      url: devServer,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
