import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('the first visit opens with the splash, and the next one doesn’t', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto('/', { waitUntil: 'commit' });
  const splash = page.locator('#splash');
  await expect(page.locator('html[data-splash]')).toBeAttached();
  await expect(splash).toContainText('26 · 06 · 2027');
  await expect(splash).toBeHidden({ timeout: 3000 });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(splash).toBeHidden();
  expect(problems).toEqual([]);
});

test('the splash can be skipped before the page’s code has loaded', async ({ page }) => {
  await page.route(/\/assets\/.*\.js$/, () => {});
  // Holds the animations still, so that only Skip can close it.
  await page.route(/\/assets\/.*\.css$/, async (route) => {
    const response = await route.fetch();
    const css = `${await response.text()} #splash { animation-play-state: paused !important }`;
    await route.fulfill({ response, body: css });
  });
  await page.goto('/', { waitUntil: 'commit' });
  const skip = page.getByRole('button', { name: 'Skip' });
  await expect(skip).toBeInViewport({ timeout: 15_000 });
  await skip.press('Enter');
  await expect(page.locator('#splash')).toBeHidden();
});

test('no splash for less motion or a link to a section', async ({ page }) => {
  await page.goto('/#countdown');
  await expect(page.locator('#splash')).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?quiet');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('#splash')).toBeHidden();
});
