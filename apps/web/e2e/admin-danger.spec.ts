import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

// The real deletes run in danger.test.ts, on a database of their own.

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/settings');
  await expect(page.getByRole('heading', { name: 'Danger zone' })).toBeVisible({
    timeout: 20_000,
  });
});

test('all data downloads once the word is typed', async ({ page }) => {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Export all data?' });
  const confirm = dialog.getByRole('button', { name: 'Export all data' });
  await confirm.click();
  await expect(dialog.getByText('The word is “export”')).toBeVisible();

  await dialog.getByRole('textbox').fill('Export');
  const download = page.waitForEvent('download');
  await confirm.click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^oo27-all-data-.*\.json$/);
  const { tables } = JSON.parse(await readFile(await file.path(), 'utf8'));
  expect(tables.settings.length).toBeGreaterThan(0);
  await expect(dialog).toBeHidden();

  await page.goto('/admin/activity?area=all_data');
  await expect(page.locator('main li').first()).toContainText('Downloaded', { timeout: 20_000 });
});

test('the wrong word deletes nothing, and cancel closes it', async ({ page }) => {
  const open = page.getByRole('button', { name: 'Delete samples' });
  test.skip(await open.isDisabled(), 'There is no sample data here');
  await open.click();
  const dialog = page.getByRole('alertdialog', { name: 'Delete all sample data?' });
  await dialog.getByRole('textbox').fill('export');
  await dialog.getByRole('button', { name: 'Delete for good' }).click();
  await expect(dialog.getByText('The word is “delete”')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeEnabled();
});

test('guests can’t be anonymised before the wedding', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Anonymise' })).toBeDisabled();
  await expect(page.getByText('You can do this after the wedding, from')).toBeVisible();
});
