import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const seal = (page: Page) => page.getByRole('link', { name: 'Open the invitation' });
const names = (page: Page) =>
  page.getByRole('heading', { name: 'Oluwasayofunmi & Oluwakayode', level: 2 });
const onward = (page: Page) => page.getByRole('link', { name: 'See our save the date' });

test.describe('someone who follows a shared link', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('opens the envelope and goes on to the site, with no splash', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await page.goto('/invite');
    await expect(names(page)).toBeHidden();
    await seal(page).click();
    await expect(names(page)).toBeVisible();
    await expect(page.getByText('Saturday, 26 June 2027')).toBeVisible();
    await expect(page.getByText('Akure, Ondo State')).toBeVisible();
    await expect(seal(page)).toBeHidden();
    await onward(page).click();
    await expect(page.locator('#top')).toBeVisible();
    await expect(page.locator('#splash')).toBeHidden();
    expect(problems).toEqual([]);
  });
});

test('the envelope opens before the page’s code has loaded', async ({ page }) => {
  await page.route(/\/assets\/.*\.js$/, () => {});
  await page.goto('/invite', { waitUntil: 'commit' });
  await seal(page).press('Enter');
  await expect(names(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(onward(page)).toBeFocused();
});

test('the way back closes the envelope', async ({ page }) => {
  await page.goto('/invite');
  // No detour to /invite/, which every guest would wait for.
  expect(new URL(page.url()).pathname).toBe('/invite');
  await seal(page).click();
  await expect(names(page)).toBeVisible();
  await page.goBack();
  await expect(seal(page)).toBeVisible();
  await expect(names(page)).toBeHidden();
});

test('the card is an invitation once invitations are out', async ({ page }) => {
  const live = {
    now: '2027-03-01T08:00:00.000Z',
    going: 0,
    memories: [],
    liveStream: { isOpen: false, url: null },
    uploadsOpen: false,
    invitationReleased: true,
    asoEbi: { isOpen: true, soldOut: [] },
  };
  await page.route('/api/live', (route) => route.fulfill({ json: live }));
  await page.goto('/invite#open');
  await expect(page.getByText('You’re invited to the wedding of')).toBeVisible();
});

test('“View admin” is there and covers nothing', async ({ page }) => {
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [430, 932],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const path of ['/invite', '/invite#open']) {
      await page.goto('about:blank');
      await page.goto(path);
      const admin = page.getByRole('link', { name: 'View admin' });
      await expect(admin).toBeInViewport({ ratio: 1 });
      const other = path === '/invite' ? page.getByText('Tap the seal to open') : onward(page);
      await expect(other).toBeInViewport({ ratio: 1 });
      const a = await admin.boundingBox();
      await expect
        .poll(
          async () => {
            const b = await other.boundingBox();
            return a && b && b.y + b.height <= a.y;
          },
          { message: `${path} at ${width} × ${height}` },
        )
        .toBe(true);
    }
  }
});

test('the invite has no accessibility problems, closed or open', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['/invite', '/invite#open']) {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [path, id, nodes.map(({ html }) => html)])).toEqual(
      [],
    );
  }
  expect(
    await page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
    ),
  ).toBe(0);
});
