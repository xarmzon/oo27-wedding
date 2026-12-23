import { expect, test } from '@playwright/test';

test('each tile opens with a tap, and the last one says the date', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#date');
  for (const name of ['day', 'month', 'year']) {
    await expect(section.getByText(/^See you on/)).toHaveCount(0);
    await section.getByRole('button', { name: `Reveal the ${name}` }).click();
  }
  await expect(section.getByText('See you on 26 June 2027!')).toBeVisible();
  await expect(section.getByRole('button', { name: 'Month: JUN' })).toBeVisible();
});

test('a tile opens by rubbing it, before the finger is lifted', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The mouse stands in for a finger');
  await page.goto('/');
  const tile = page.getByRole('button', { name: 'Reveal the day' });
  // Hydration has to be finished, or the first movements are lost.
  await page.waitForLoadState('networkidle');
  await tile.scrollIntoViewIfNeeded();
  const box = await tile.boundingBox();
  if (!box) throw new Error('The tile is not on the page');
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 10, box.y + box.height - 10, { steps: 30 });
  await expect(page.getByRole('button', { name: 'Day: 26' })).toBeVisible();
  await page.mouse.up();
});

test('tiles open from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Reveal the year' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Year: 2027' })).toBeVisible();
});

test('the wedding can be added to a calendar', async ({ page, request }) => {
  await page.goto('/');
  const section = page.locator('#save-the-date');
  const file = await section.getByRole('link', { name: 'Add to calendar' }).getAttribute('href');
  const response = await request.get(file ?? '');
  expect(response.headers()['content-type']).toContain('text/calendar');
  const text = await response.text();
  expect(text).toContain('DTSTART;VALUE=DATE:20270626');
  expect(text).toContain('DTEND;VALUE=DATE:20270627');

  const google = section.getByRole('link', { name: 'Use Google Calendar instead' });
  expect(await google.getAttribute('href')).toContain('dates=20270626%2F20270627');
});

test('phones get “Scroll down” and wider screens “See the date”', async ({ page, isMobile }) => {
  await page.goto('/');
  const hero = page.locator('#top');
  await expect(hero.getByRole('link', { name: 'Scroll down' })).toBeVisible({ visible: isMobile });
  await expect(hero.getByRole('link', { name: 'See the date' })).toBeVisible({
    visible: !isMobile,
  });
});
