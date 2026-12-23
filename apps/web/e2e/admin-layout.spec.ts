import { expect, test } from '@playwright/test';

// These run on the dev server, the only place a sign-in works without Cloudflare.

test.beforeEach(async ({ page }) => {
  await page.goto('/admin');
  // The dev server sends over 150 separate files, which is slow while other tests run.
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible({
    timeout: 20_000,
  });
});

test('every section opens from the menu', async ({ page, isMobile }) => {
  const sections = ['Guests', 'Aso-ebi', 'Moderation', 'Content', 'Games', 'Settings', 'Activity'];
  for (const name of sections) {
    if (isMobile) await page.getByRole('button', { name: 'More', exact: true }).click();
    const menu = page.getByRole('navigation', { name: 'Admin sections' });
    await menu.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page).toHaveTitle(`${name} · O & O admin`);
    if (isMobile) await expect(menu).toBeHidden();
    else await expect(menu.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
  }
});

test('the phone tab bar switches sections', async ({ page, isMobile }) => {
  const tabs = page.getByRole('navigation', { name: 'Main sections' });
  if (!isMobile) {
    await expect(tabs).toBeHidden();
    return;
  }
  await tabs.getByRole('link', { name: 'Moderation' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Moderation' })).toBeVisible();
  await expect(tabs.getByRole('link', { name: 'Moderation' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('the account menu shows who is signed in and offers a way out', async ({ page }) => {
  await page.getByRole('button', { name: 'Your account' }).click();
  await expect(page.getByRole('menu')).toContainText('@');
  await expect(page.getByRole('menuitem', { name: 'Sign out' })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  );
});

test('the account menu works from the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Your account' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'View site' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/cdn-cgi/access/logout');
});

test('the site links to the admin, but only for someone who has signed in', async ({
  page,
  browser,
}) => {
  await expect(page.locator('main').getByRole('link', { name: 'View site' })).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: 'View admin' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

  const guest = await browser.newPage();
  await guest.goto(new URL('/', page.url()).href, { waitUntil: 'networkidle' });
  await expect(guest.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(guest.getByRole('link', { name: 'View admin' })).toBeHidden();
  await guest.close();
});

test('a folded menu stays folded after a reload', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have the tab bar instead');
  const sidebar = page.locator('[data-slot="sidebar"][data-state]');
  await page.locator('header').getByRole('button', { name: 'Toggle menu' }).click();
  await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
  await page.reload();
  await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
});

test('nothing scrolls sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // The charts are drawn again a moment after the screen changes size.
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  await expect.poll(overflow).toBe(0);
});
