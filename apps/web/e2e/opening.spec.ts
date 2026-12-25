import { expect, type Page, test } from '@playwright/test';

const isSkipping = (page: Page) =>
  page
    .locator('#story')
    .evaluate((section) => getComputedStyle(section).contentVisibility === 'auto');

test('the sections far down wait until the guest moves', async ({ page, isMobile }) => {
  await page.goto('/');
  expect(await isSkipping(page)).toBe(true);
  if (isMobile) await page.touchscreen.tap(200, 300);
  else await page.mouse.wheel(0, 50);
  await expect.poll(() => isSkipping(page)).toBe(false);
});

test('“Our story” lands on the story', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Only wide screens have this link.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('a[href="#story"]').click();
  const top = () =>
    page.locator('#story').evaluate((section) => Math.round(section.getBoundingClientRect().top));
  await expect.poll(async () => Math.abs(await top())).toBeLessThanOrEqual(1);
});

test('a page that opens further down never waits', async ({ page }) => {
  await page.goto('/#rsvp');
  expect(await isSkipping(page)).toBe(false);
  await page.goto('/');
  await page.reload();
  expect(await isSkipping(page)).toBe(false);
});

test('a jump without a touch or a key, as a screen reader makes, stays where it lands', async ({
  page,
}) => {
  await page.goto('/');
  const title = page.locator('#moments-title');
  await title.evaluate((heading) => heading.scrollIntoView({ block: 'center' }));
  await expect.poll(() => isSkipping(page)).toBe(false);
  await expect(title).toBeInViewport();
  const middle = await title.evaluate((heading) => {
    const { top, bottom } = heading.getBoundingClientRect();
    return (top + bottom) / 2 / window.innerHeight;
  });
  expect(middle).toBeGreaterThan(0.4);
  expect(middle).toBeLessThan(0.6);
});

test('a guest who scrolls before the page has started stays where they are', async ({ page }) => {
  let start = () => {};
  const started = new Promise<void>((resolve) => {
    start = resolve;
  });
  await page.route('**/assets/*.js', async (route) => {
    await started;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const title = page.locator('#moments-title');
  await title.evaluate((heading) => heading.scrollIntoView({ block: 'center' }));
  await expect(title).toBeInViewport();

  const live = page.waitForRequest('**/api/live');
  start();
  await live;
  await page.waitForLoadState('networkidle');
  await expect(title).toBeInViewport();
});
