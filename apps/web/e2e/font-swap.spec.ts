import { expect, type Page, test } from '@playwright/test';

// Two fonts never match letter for letter. Lighthouse shows a shift below this as 0.
const ROUNDS_TO_ZERO = 0.0005;

async function withoutAppleFonts(page: Page) {
  await page.route(/\.css$/, async (route) => {
    const response = await route.fetch();
    const css = (await response.text()).replace(
      /-apple-system,\s*BlinkMacSystemFont,\s*["']?SF Pro Text["']?,/g,
      '',
    );
    await route.fulfill({ response, body: css });
  });
}

/**
 * Apple devices use their system font, so a Mac never shows this problem. The test removes the
 * Apple fonts and delays Inter, which is what a guest on Android with a slow connection gets.
 */
for (const width of [320, 412, 768, 1350]) {
  test(`text stays put when Inter arrives late, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await withoutAppleFonts(page);
    await page.route(/\.woff2$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    });
    await page.addInitScript(() => {
      const shifts: number[] = [];
      Object.assign(window, { shifts });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          shifts.push((entry as PerformanceEntry & { value: number }).value);
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });

    const inter = page.waitForResponse(/inter-latin-wght.*\.woff2$/);
    await page.goto('/');
    await inter;
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const shifts = await page.evaluate(() => (window as unknown as { shifts: number[] }).shifts);
    expect(shifts.reduce((sum, shift) => sum + shift, 0)).toBeLessThan(ROUNDS_TO_ZERO);
  });
}

test('prices load only the “₦”, not every other letter', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (request) => fonts.push(...(request.url().match(/inter-[a-z-]+/) ?? [])));
  await withoutAppleFonts(page);
  await page.goto('/');
  await page.locator('#aso-ebi').scrollIntoViewIfNeeded();
  await expect.poll(() => fonts).toContain('inter-naira-');
  expect(fonts.filter((font) => font.startsWith('inter-latin-ext'))).toEqual([]);
});
