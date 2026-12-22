import { expect, test } from '@playwright/test';

// These run against a production build without an admin list, so nobody should get in.

test('the admin renders in the browser only', async ({ request }) => {
  const response = await request.get('/admin');
  expect(await response.text()).not.toContain('<h1');
  expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');
});

test('a visitor without a sign-in is refused', async ({ page }) => {
  const session = page.waitForResponse(/_serverFn/);
  await page.goto('/admin');
  expect((await session).status()).toBe(403);
  await expect(page.getByRole('heading', { name: 'You can’t open the admin' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/admin');
  await expect(page.getByRole('link', { name: 'Sign out' })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  );
});

test('a forged sign-in is refused', async ({ page }) => {
  await page.setExtraHTTPHeaders({
    'Cf-Access-Jwt-Assertion': 'eyJhbGciOiJub25lIn0.eyJlbWFpbCI6InlvdUBleGFtcGxlLmNvbSJ9.',
  });
  const session = page.waitForResponse(/_serverFn/);
  await page.goto('/admin');
  expect((await session).status()).toBe(403);
});

test('a lost connection offers a retry instead of a refusal', async ({ page }) => {
  await page.route(/_serverFn/, (route) => route.abort());
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'The admin didn’t load' })).toBeVisible();

  await page.unroute(/_serverFn/);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'You can’t open the admin' })).toBeVisible();
});
