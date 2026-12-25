import { type BrowserContext, expect, type Page, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

/** One visit with a connection, until everything is saved. */
async function visit(page: Page, path = '/') {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  // The last thing it saves is a logo further down, which nothing else loads.
  if (path !== '/') return;
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const logo = [...document.querySelectorAll<HTMLImageElement>('footer img')].find(
          (image) => image.getClientRects().length > 0,
        );
        return Boolean(logo?.currentSrc && (await caches.match(logo.currentSrc)));
      }),
    )
    .toBe(true);
}

const goOffline = (context: BrowserContext) => context.setOffline(true);

/** Scrolls to every picture, and lists those that didn't load. */
const brokenPictures = (page: Page) =>
  page.evaluate(async () => {
    const shown = [...document.images].filter((image) => image.getClientRects().length > 0);
    for (const image of shown) {
      image.scrollIntoView();
      await image.decode().catch(() => {});
    }
    return shown.filter((image) => image.naturalWidth === 0).map((image) => image.currentSrc);
  });

test('nothing is saved before the guest’s first move', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistrations())).toEqual([]);
});

test('after one visit, both pages open without a connection', async ({ page, context }) => {
  await visit(page);
  await goOffline(context);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));

  await page.goto('/?from=home-screen');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await brokenPictures(page)).toEqual([]);

  const travel = page.locator('#travel');
  await expect(async () => {
    await travel.getByRole('tab', { name: 'Where to stay' }).click();
    await expect(travel.getByText('Short-let apartments')).toBeVisible({ timeout: 300 });
  }).toPass();

  await page.goto('/invite');
  await expect(page.getByRole('heading', { name: 'A card from Sayo & Kayode' })).toBeAttached();
  expect(problems).toEqual([]);
});

test('a form without a connection says so, and keeps the answers', async ({ page, context }) => {
  await visit(page);
  await goOffline(context);
  await page.goto('/#rsvp');
  const form = page.locator('#rsvp');
  await form.getByLabel('Your name').fill('Tolu Adeyemi');
  await form.getByRole('button', { name: 'Lagos' }).or(form.getByText('Lagos')).first().click();
  await form.getByRole('switch').click();
  await form.getByRole('button', { name: 'Count me in' }).click();
  await expect(form.getByRole('alert')).toContainText('Check your connection');
  await expect(form.getByLabel('Your name')).toHaveValue('Tolu Adeyemi');
});

test('any other page says there is no connection', async ({ page, context }) => {
  await visit(page);
  await goOffline(context);
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { name: 'You’re offline' })).toBeVisible();
  expect(await brokenPictures(page)).toEqual([]);
  await page.getByRole('link', { name: 'Go to the front page' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/kayode/i);
});

test('with a connection the newest page wins', async ({ page, context }) => {
  await visit(page);
  await page.evaluate(async () => {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      if (await cache.match('/')) await cache.put('/', new Response('An old copy'));
    }
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await goOffline(context);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('an update keeps what the new page still uses, and drops the rest', async ({ page }) => {
  await page.goto('/');
  const used = await page.evaluate(async () => {
    const src = document.querySelector('picture img')?.getAttribute('src') ?? '';
    const old = await caches.open('oo27-site-old');
    for (const path of [src, '/assets/old-code.js', '/api/live']) {
      await old.put(path, new Response('From the last version'));
    }
    return src;
  });
  await visit(page);
  const kept = (path: string) => page.evaluate(async (key) => !!(await caches.match(key)), path);
  await expect.poll(() => kept('/assets/old-code.js')).toBe(false);
  expect(await page.evaluate(() => caches.keys())).not.toContain('oo27-site-old');
  expect([await kept(used), await kept('/api/live')]).toEqual([true, true]);
});

test('the admin is never saved', async ({ page, context }) => {
  await visit(page);
  await page.goto('/admin').catch(() => {});
  const saved = await page.goto('/').then(() =>
    page.evaluate(async () => {
      const names = await caches.keys();
      const lists = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
      return lists.flat().map(({ url }) => new URL(url).pathname);
    }),
  );
  expect(saved).toContain('/invite');
  expect(saved.filter((path) => /admin|charts/.test(path))).toEqual([]);
  await goOffline(context);
  await expect(page.goto('/admin')).rejects.toThrow(/ERR_INTERNET_DISCONNECTED/);
});
