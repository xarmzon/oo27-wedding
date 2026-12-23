import { expect, type Page, test } from '@playwright/test';

const entries = (page: Page) => page.locator('main li');

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('an edit shows up with what it was before and after', async ({ page, isMobile }) => {
  // Desktop and phone run at the same time, so each edits its own question.
  const question = isMobile ? 'Can I send a gift?' : 'Where should I stay?';
  await page.goto('/admin/content/faq');
  await page.getByRole('button', { name: `Edit ${question}` }).click({ timeout: 20_000 });
  const form = page.getByRole('dialog', { name: 'Edit question' });
  const answer = form.getByLabel('Answer');
  const before = await answer.inputValue();
  const save = async (text: string) => {
    await answer.fill(text);
    await form.getByRole('button', { name: 'Save' }).click();
    await expect(form).toBeHidden();
  };
  await save(`${before} Really.`);

  await page.goto('/admin/activity?area=faq');
  await entries(page).getByRole('button').filter({ hasText: question }).first().click();
  const details = page.getByRole('dialog', { name: question });
  await expect(details).toContainText('Edited in Questions by');
  await expect(details.getByText('Before').locator('..')).toContainText(before);
  await expect(details.getByText('After').locator('..')).toContainText(`${before} Really.`);
  await details.getByRole('button', { name: 'Close' }).click();
  await expect(details).toBeHidden();

  await page.goto('/admin/content/faq');
  await page.getByRole('button', { name: `Edit ${question}` }).click({ timeout: 20_000 });
  await save(before);
});

test('the list can be narrowed to one section, and cleared', async ({ page }) => {
  await page.goto('/admin/activity');
  await expect(page.getByRole('combobox', { name: 'Section' })).toBeVisible({ timeout: 20_000 });
  await choose(page, 'Section', 'Colours of the day');
  await expect(page).toHaveURL(/area=colour/);
  await expect(page.getByText('Nothing here matches what you chose.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).not.toHaveURL(/area=/);
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
});
