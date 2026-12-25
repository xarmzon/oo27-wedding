import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const section = (page: Page) => page.locator('#on-the-day');

const answer = (page: Page, isOpen: boolean) =>
  page.route('/api/live', (route) =>
    route.fulfill({
      json: {
        now: '2027-06-26T08:00:00.000Z',
        going: null,
        memories: [],
        liveStream: { isOpen, url: isOpen ? 'https://example.com/live' : null },
        uploadsOpen: false,
        invitationReleased: false,
        asoEbi: { isOpen: true, soldOut: [] },
      },
    }),
  );

test('before the day, guests can put a reminder in their calendar', async ({ page, request }) => {
  await answer(page, false);
  await page.goto('/');
  await expect(section(page).getByText('The link appears right here on 26 June.')).toBeVisible();
  await expect(section(page).getByRole('link', { name: 'Watch now' })).toHaveCount(0);
  await expect(section(page).getByText('Opens on 26 June')).toBeVisible();

  const reminder = section(page).getByRole('link', { name: 'Remind me on the day' });
  const file = await request.get((await reminder.getAttribute('href')) ?? '');
  expect(file.headers()['content-type']).toContain('text/calendar');
  const text = (await file.text()).replaceAll('\r\n ', '');
  expect(text).toContain('SUMMARY:Watch Sayo & Kayode’s wedding live');
  expect(text).toContain('DTSTART;VALUE=DATE:20270626');
  expect(text).toContain('TRIGGER:PT8H');
  expect(text).toContain('/#on-the-day');
});

test('the link appears by itself for a guest who is waiting on the page', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-06-26T09:00:00+01:00') });
  await answer(page, false);
  await page.goto('/');
  await expect(section(page).getByText('Remind me on the day')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await answer(page, true);
  await page.clock.runFor(61_000);
  await expect(section(page).getByRole('link', { name: 'Watch now' })).toHaveAttribute(
    'href',
    'https://example.com/live',
  );
  await expect(section(page).getByText('We’re live from Akure.')).toBeVisible();
  await expect(section(page).getByText('Remind me on the day')).toHaveCount(0);
});

test('the steps for the home screen open in the card', async ({ page, isMobile }) => {
  await answer(page, false);
  await page.goto('/');
  await section(page).getByText('Show me how').click();
  await expect(section(page).getByRole('listitem')).toHaveCount(isMobile ? 3 : 6);
  const { violations } = await new AxeBuilder({ page }).include('#on-the-day').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});
