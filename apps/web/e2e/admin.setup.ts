import { expect, test } from '@playwright/test';

// The dev server compiles the admin on its first visit, and reloads the page when it finds new
// packages. Do that once here, so it can't time out the real tests.
test('the dev server compiles the admin', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.getByRole('group', { name: /^Sign-ups a day/ })).toBeVisible({
    timeout: 25_000,
  });
  await page.goto('/admin/aso-ebi');
  await expect(page.getByRole('tab', { name: 'Orders' })).toBeVisible({ timeout: 25_000 });
  await page.goto('/admin/moderation');
  await expect(page.getByRole('tab', { name: /^Wishes/ })).toBeVisible({ timeout: 25_000 });
  await page.goto('/admin/content/story');
  await expect(page.getByRole('button', { name: 'Add milestone' })).toBeVisible({
    timeout: 25_000,
  });
  await page.goto('/admin/content/photos');
  await expect(page.getByRole('button', { name: /Main photo/ })).toBeVisible({ timeout: 25_000 });
  await page.goto('/admin/games');
  await expect(page.getByRole('button', { name: 'Add question' })).toBeVisible({
    timeout: 25_000,
  });
  await page.goto('/admin/settings');
  await expect(page.getByRole('button', { name: 'Edit Wedding' })).toBeVisible({
    timeout: 25_000,
  });
  await page.goto('/admin/publish');
  await expect(page.locator('main').getByRole('link', { name: 'View site' })).toBeVisible({
    timeout: 25_000,
  });
  await page.goto('/admin/activity');
  await expect(page.locator('main').getByRole('combobox').first()).toBeVisible({ timeout: 25_000 });
  await page.goto('/admin/guests');
  await expect(page.getByRole('checkbox').first()).toBeVisible({ timeout: 25_000 });
});
