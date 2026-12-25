import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the hero says who, when and where', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('#top');
  await expect(hero.getByText('Saturday, 26 June 2027')).toBeVisible();
  await expect(hero.getByText('Akure, Ondo State')).toBeVisible();
  const photo = hero.getByRole('img', { name: /Oluwasayofunmi and Oluwakayode in matching green/ });
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('every visitor sees the way to the admin', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'View admin' })).toBeInViewport();
});

test('the front page has no accessibility problems', async ({ page }) => {
  await page.goto('/');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
});

test('nothing moves for guests who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#top')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
    ),
  ).toBe(0);
});

test('phones download the photo once, at the size they show it', async ({ browser }) => {
  for (const [width, height, scale, size] of [
    [320, 568, 2, 680],
    [360, 740, 2, 680],
    [412, 823, 1.75, 680],
    [390, 844, 3, 1170],
  ] as const) {
    const context = await browser.newContext({
      viewport: { width, height },
      screen: { width, height },
      deviceScaleFactor: scale,
    });
    const page = await context.newPage();
    const files = new Set<string>();
    page.on('request', (request) => {
      if (request.url().includes('/couple-green-')) files.add(new URL(request.url()).pathname);
    });
    await page.goto('http://localhost:4173/');
    const photo = page.locator('#top picture', { has: page.getByAltText(/matching green/) });
    const chosen = await photo.locator('img').evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      const file = new URL(img.currentSrc).pathname;
      return [...(img.parentElement?.querySelectorAll('source') ?? [])]
        .flatMap(({ srcset }) => srcset.split(', '))
        .find((entry) => entry.startsWith(file));
    });
    const name = `${width}px at ${scale}x`;
    expect(chosen, name).toContain(` ${size}w`);
    expect([...files], name).toHaveLength(1);
    await context.close();
  }
});

test('the photo is the picture the browser times the page by', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'On wide screens the photo starts below the first screen');
  await page.addInitScript(() => {
    const pictures: string[] = [];
    Object.assign(window, { pictures });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        pictures.push((entry as PerformanceEntry & { url: string }).url);
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  // Long enough for the background to have faded in.
  await page.waitForTimeout(2500);
  const pictures = await page.evaluate(
    () => (window as unknown as { pictures: string[] }).pictures,
  );
  expect(pictures.at(-1)).toContain('couple-green');
});

test('no flower or petal lies over the faces in the photo', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only phones have flowers around the photo');
  await page.goto('/');
  const photo = page.locator('#top').getByRole('img', { name: /matching green/ });
  const covered = await photo.evaluate((img) => {
    for (const element of document.querySelectorAll<HTMLElement>('#top [aria-hidden] *')) {
      element.style.pointerEvents = 'auto';
    }
    const { left, top, width, height } = img.getBoundingClientRect();
    const points = [0.3, 0.4, 0.5, 0.6].flatMap((y) =>
      [0.1, 0.3, 0.5, 0.7, 0.9].map((x) => [x, y]),
    );
    return points.filter(
      ([x = 0, y = 0]) => document.elementFromPoint(left + x * width, top + y * height) !== img,
    );
  });
  expect(covered).toEqual([]);
});
