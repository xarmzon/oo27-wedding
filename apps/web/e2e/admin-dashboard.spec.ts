import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByRole('group', { name: /^Aso-ebi units/ })).toBeVisible({
    timeout: 20_000,
  });
});

test('shows every number, chart and memory, and fits the screen', async ({ page }) => {
  const main = page.locator('main');
  for (const label of ['People coming', 'Needs review', 'Aso-ebi received', 'Game plays']) {
    await expect(main.getByRole('link', { name: label })).toBeVisible();
  }
  await expect(main.getByRole('link', { name: /^Days to go/ })).toContainText('26 Jun 2027');
  await expect(main.getByRole('group', { name: /^Sign-ups a day/ })).toBeVisible();
  await expect(main.getByRole('img', { name: /^People by city/ })).toBeVisible();
  await expect(main.getByRole('link', { name: /Open since|Opens/ })).toHaveCount(6);
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
});

test('a number opens the page behind it', async ({ page }) => {
  await page.getByRole('link', { name: /^On WhatsApp/ }).click();
  await expect(page).toHaveURL(/\/admin\/guests\?.*whatsapp=yes/);
});

test('both lists download from here', async ({ page }) => {
  for (const [button, file] of [
    ['Export guests', /guests.*\.csv$/],
    ['Export orders', /aso-ebi-orders.*\.csv$/],
  ] as const) {
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: button }).click();
    expect((await download).suggestedFilename()).toMatch(file);
  }
});
