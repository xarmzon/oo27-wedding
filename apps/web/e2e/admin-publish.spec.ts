import { expect, test } from '@playwright/test';

test('an edited question waits to be published, then goes live', async ({ page, isMobile }) => {
  // Publishing clears the list for everyone, so desktop and phone would undo each other's checks.
  test.skip(isMobile, 'Checked on desktop');
  const question = 'Are children welcome?';
  const header = page.getByRole('banner').getByRole('link', { name: /^Publish/ });
  const change = page.locator('main li').filter({ hasText: question });

  await page.goto('/admin/content/faq');
  await page.getByRole('button', { name: `Edit ${question}` }).click({ timeout: 20_000 });
  const edit = page.getByRole('dialog', { name: 'Edit question' });
  const answer = edit.getByLabel('Answer');
  const before = await answer.inputValue();
  const save = async (text: string) => {
    await answer.fill(text);
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(edit).toBeHidden();
  };
  await save(`${before} Truly.`);

  await expect(header).toContainText(/\d+ changes? waiting/);
  await header.click();
  await expect(page.getByRole('heading', { level: 2, name: /changes? to publish/ })).toBeVisible();
  await expect(change).toContainText('Edited');

  const confirm = page.getByRole('alertdialog', { name: /^Publish \d+ changes?\?$/ });
  await page.getByRole('button', { name: 'Publish now' }).click();
  await confirm.getByRole('button', { name: 'Not yet' }).click();
  await expect(confirm).toBeHidden();
  await expect(change).toContainText('Edited');

  await page.getByRole('button', { name: 'Publish now' }).click();
  await confirm.getByRole('button', { name: 'Publish' }).click();
  await expect(change).toBeHidden();
  const history = page.locator('section').filter({ hasText: 'Past publishes' }).last();
  await expect(history.getByRole('listitem').first()).toContainText('Live');

  await page.goto('/admin/content/faq');
  await page.getByRole('button', { name: `Edit ${question}` }).click({ timeout: 20_000 });
  await save(before);
});

test('the publish page fits the screen', async ({ page }) => {
  await page.goto('/admin/publish');
  await expect(page.locator('main').getByRole('link', { name: 'View site' })).toBeVisible({
    timeout: 20_000,
  });
  const extra = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await extra()).toBe(0);
});
