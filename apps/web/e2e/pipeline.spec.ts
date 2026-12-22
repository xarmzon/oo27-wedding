import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

const JS_BUDGET_BYTES = 120_000;

test('the home page is prerendered and hydrates without errors', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('Oluwasayofunmi');

  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oluwasayofunmi & Oluwakayode');
  // Start removes its bootstrap global once hydration has finished.
  await page.waitForFunction(() => !('$_TSR' in window));
  expect(problems).toEqual([]);
});

test('the admin renders in the browser only', async ({ page, request }) => {
  const response = await request.get('/admin');
  expect(await response.text()).not.toContain('The dashboard arrives');
  expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Admin' })).toBeVisible();
});

test('every kind of response has the security headers', async ({ request }) => {
  for (const path of ['/', '/admin', '/api/health', '/no-such-page', '/robots.txt']) {
    const headers = (await request.get(path)).headers();
    expect(headers['strict-transport-security'], path).toBeTruthy();
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy'], path).toContain('camera=(self)');
  }
  for (const path of ['/', '/admin', '/no-such-page']) {
    const policy = (await request.get(path)).headers()['content-security-policy'] ?? '';
    const scriptSrc = policy.match(/script-src [^;]+/)?.[0];
    expect(scriptSrc, path).toMatch(/'(nonce|sha256)-/);
    expect(scriptSrc, path).not.toContain('unsafe-inline');
  }
});

test('the database and photo bucket respond', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(await response.json()).toEqual({ ok: true, db: true, media: true });
});

test('an unknown page is a 404', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'We can’t find that page' })).toBeVisible();
});

test('the home page has no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('the home page stays inside the JavaScript budget', async ({ request }) => {
  const html = await (await request.get('/')).text();
  const scripts = new Set(html.match(/\/assets\/[\w-]+\.js/g));
  expect(scripts.size).toBeGreaterThan(0);

  let total = 0;
  for (const path of scripts) total += gzipSync(await (await request.get(path)).body()).length;
  expect(total).toBeLessThanOrEqual(JS_BUDGET_BYTES);
});
