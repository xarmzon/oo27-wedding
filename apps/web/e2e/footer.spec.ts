import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const beginning = 'one phone number passed on by a friend';

test('seven taps on the logo open the secret, and closing it hides it again', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => !('$_TSR' in window));
  const logo = page.getByRole('contentinfo').getByRole('button', { name: 'Our 27 logo' });
  const note = page.getByRole('dialog', { name: 'You found our secret' });
  const hint = page.getByRole('contentinfo').getByRole('status');
  await expect(hint).toHaveText('Psst… we hid a secret here. Tap our logo 7 times to open it.');
  await logo.click();
  await expect(hint).toHaveText('Keep going! 6 more taps…');
  for (let tap = 1; tap < 6; tap += 1) await logo.click();
  await expect(hint).toHaveText('One more tap…');
  await expect(note).toBeHidden();
  await logo.click();
  await expect(note).toContainText(beginning);
  await expect(note.getByText('With love, Sayo & Kayode')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  await note.getByRole('button', { name: 'Close' }).click();
  await expect(note).toBeHidden();
  await logo.click();
  await expect(note).toBeHidden();
});

test('the page doesn’t give the secret away', async ({ request }) => {
  expect(await (await request.get('/')).text()).not.toContain(beginning);
});

test('a secret that couldn’t load comes with the next tap', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => !('$_TSR' in window));
  await page.route(/_serverFn/, (route) => route.abort());
  const logo = page.getByRole('contentinfo').getByRole('button', { name: 'Our 27 logo' });
  for (let tap = 0; tap < 7; tap += 1) await logo.click();
  await expect(page.getByText('That didn’t open. Tap the logo again.')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.unroute(/_serverFn/);
  await logo.click();
  await expect(page.getByRole('dialog')).toContainText(beginning);
});
