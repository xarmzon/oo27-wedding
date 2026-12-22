import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:4173';

// Runs against the built site, so run `pnpm build` first.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { baseURL, channel: 'chrome', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: { command: 'pnpm preview', url: baseURL, reuseExistingServer: !process.env.CI },
});
