import { expect, type Page, test } from '@playwright/test';

const live = {
  now: '2027-06-24T08:00:00.000Z',
  going: null as string | null,
  memories: [],
  liveStream: { isOpen: false, url: null },
  uploadsOpen: false,
  invitationReleased: false,
  asoEbi: { isOpen: true, soldOut: [] },
};
const answer = (page: Page, changes: Partial<typeof live>) =>
  page.route('/api/live', (route) => route.fulfill({ json: { ...live, ...changes } }));

/** Loads the page a minute early, then stops the clock at this moment. */
async function openAt(page: Page, iso: string) {
  const moment = new Date(iso);
  await page.clock.install({ time: moment.getTime() - 60_000 });
  await page.goto('/');
  await expect(page.getByRole('timer')).not.toContainText('–');
  await page.clock.pauseAt(moment);
}

test('the countdown runs, and says how far along the couple are', async ({ page }) => {
  await openAt(page, '2027-06-24T08:57:56+01:00');
  const section = page.locator('#countdown');
  await expect(section.getByRole('timer')).toHaveText('2 days1 hours2 minutes4 seconds');
  await page.clock.runFor(5000);
  await expect(section.getByRole('timer')).toContainText('1 minutes59 seconds');
  await expect(section.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '98');
  await expect(section.getByText('We’re 98% of the way to forever.')).toBeVisible();
});

test('the countdown stops at the wedding', async ({ page }) => {
  await openAt(page, '2027-06-26T09:59:58+01:00');
  const section = page.locator('#countdown');
  await expect(section.getByRole('heading', { name: 'Until we say “I do”' })).toBeVisible();
  await page.clock.runFor(4000);
  await expect(section.getByRole('heading', { name: 'We said “I do”' })).toBeVisible();
  await expect(section.getByRole('timer')).toHaveText('0 days0 hours0 minutes0 seconds');
});

test('the page shows who is coming and that invitations are out', async ({ page }) => {
  await answer(page, { going: '200–249', invitationReleased: true });
  await page.goto('/');
  await expect(page.getByText('200–249 people are coming so far')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Our invitations are out' })).toHaveAttribute(
    'href',
    '/invite',
  );
  await expect(page.getByText('Formal invitation to follow')).toHaveCount(0);
});

test('without live data the page still makes sense', async ({ page }) => {
  await page.route('/api/live', (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto('/');
  await expect(page.locator('#countdown').getByText(/% of the way/)).toBeVisible();
  await expect(page.getByText(/coming so far/)).toHaveCount(0);
  await expect(page.getByText('Formal invitation to follow')).toBeVisible();
});

test('the live address answers with fresh data', async ({ request }) => {
  const response = await request.get('/api/live');
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toBe('public, max-age=30');
  const body = await response.json();
  expect(Date.parse(body.now)).toBeGreaterThan(0);
  expect(body.going === null || body.going.includes('–')).toBe(true);
});
