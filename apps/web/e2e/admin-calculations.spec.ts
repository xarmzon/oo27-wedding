import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the sample data and run at the same time, so each test that changes
// something adds its own calculation, and deletes what it made.
const drawer = (page: Page, name: string) => page.getByRole('dialog', { name });
const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });

async function open(page: Page) {
  await page.goto('/admin/calculations');
  await expect(card(page, 'Food for guests')).toBeVisible({ timeout: 20_000 });
}

async function choose(page: Page, name: string, item: string) {
  await page.getByRole('button', { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

async function remove(page: Page, name: string) {
  await choose(page, name, 'Delete');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(card(page, name)).toHaveCount(0);
}

test('a calculation adds up as it is typed, and is copied and compared', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const name = isMobile ? 'Phone drinks' : 'Desktop drinks';
  await open(page);
  await page.getByRole('button', { name: 'Add calculation' }).click();
  const form = drawer(page, 'Add calculation');
  const total = form.getByRole('status').filter({ hasText: 'Total' });
  await form.getByRole('textbox', { name: 'What are you working out?' }).fill(name);
  await form.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: 'Drinks', exact: true }).click();

  const first = form.getByRole('group', { name: 'Item 1' });
  await first.getByRole('textbox', { name: 'What is it?' }).fill('Bottles');
  await first.getByRole('textbox', { name: 'Quantity' }).fill('2');
  await first.getByRole('textbox', { name: 'Price each' }).fill('500');
  await expect(total).toContainText('₦1,000');
  await expect(total).toBeInViewport({ ratio: 1 });

  await first.getByRole('switch', { name: 'For each guest' }).click();
  await expect(
    form.getByText(/^Leave it empty to follow the sign-ups: \d+ so far\.$/),
  ).toBeVisible();
  await expect(total).toContainText(/₦1,000 for each of the \d+ guests signed up so far/);
  await form.getByRole('textbox', { name: 'Number of guests' }).fill('200');
  await expect(first).toContainText('400 × ₦500');
  await expect(total).toContainText('₦200,000');

  await form.getByRole('button', { name: 'Add item' }).click();
  const second = form.getByRole('group', { name: 'Item 2' });
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(second.getByText('Enter a name')).toBeVisible();
  await second.getByRole('textbox', { name: 'What is it?' }).fill('Ice');
  await second.getByRole('textbox', { name: 'Price each' }).fill('20,000');
  await form.getByRole('radio', { name: 'discount' }).click();
  await form.getByRole('textbox', { name: 'How many percent?' }).fill('10');
  await expect(total).toContainText('−₦22,000');
  await expect(total).toContainText('₦198,000');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await expect(card(page, name)).toContainText('₦198,000');
  await expect(card(page, name)).toContainText('₦990 for each of 200 guests');

  await choose(page, name, 'Copy to compare');
  const copy = drawer(page, 'Copy to compare');
  await copy.getByRole('textbox', { name: 'Number of guests' }).fill('100');
  await copy.getByRole('button', { name: 'Save' }).click();
  const compare = drawer(page, 'Compare two options');
  await expect(compare).toContainText(`${name} (option 2) costs ₦90,000 less.`);
  await expect(compare.getByRole('row', { name: /^Bottles/ })).toContainText('₦200,000₦100,000');
  const option = `${name} (option 2)`;
  await compare.getByRole('button', { name: `Add “${option}” to expenses` }).click();
  await page.getByRole('menuitem', { name: 'All as one expense' }).click();
  await expect(compare.getByText(`“${option}” is in your expenses`)).toBeVisible();
  await expect(compare.getByText('your budgets count both')).toBeVisible();
  await page.keyboard.press('Escape');

  await remove(page, option);
  await remove(page, name);
  await page.getByRole('button', { name: 'Undo' }).first().click();
  await expect(card(page, name)).toBeVisible();
  await remove(page, name);

  await page.goto('/admin/money?tab=expenses');
  await choose(page, option, 'Delete');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('button', { name: `Actions for ${option}` })).toHaveCount(0);
});

test('items become expenses once, with the estimate beside the real price', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const prefix = isMobile ? 'Phone' : 'Desktop';
  const name = `${prefix} souvenirs`;
  await open(page);
  await page.getByRole('button', { name: 'Add calculation' }).click();
  const form = drawer(page, 'Add calculation');
  await form.getByRole('textbox', { name: 'What are you working out?' }).fill(name);
  await form.getByRole('radio', { name: 'groom' }).click();
  for (const [i, item] of ['mugs', 'fans'].entries()) {
    if (i > 0) await form.getByRole('button', { name: 'Add item' }).click();
    const box = form.getByRole('group', { name: `Item ${i + 1}` });
    await box.getByRole('textbox', { name: 'What is it?' }).fill(`${prefix} ${item}`);
    await box.getByRole('textbox', { name: 'Price each' }).fill('1,000');
  }
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();

  const mine = card(page, name);
  await mine.getByRole('button', { name: 'Add to expenses' }).click();
  await page.getByRole('menuitem', { name: `${prefix} mugs` }).click();
  await expect(mine.getByText('In expenses')).toHaveCount(1);
  await mine.getByRole('button', { name: 'Add to expenses' }).click();
  await expect(page.getByRole('menuitem', { name: 'All as one expense' })).toHaveCount(0);
  await page.getByRole('menuitem', { name: `${prefix} fans` }).click();
  await expect(mine.getByText('In your expenses')).toBeVisible();
  await remove(page, name);

  await page.goto('/admin/money?tab=expenses');
  const row = (item: string) =>
    page
      .locator('main')
      .locator('tr, li')
      .filter({ hasText: `${prefix} ${item}` });
  await expect(row('mugs')).toContainText('As estimated', { timeout: 20_000 });
  await choose(page, `${prefix} mugs`, 'Edit');
  const edit = drawer(page, 'Edit expense');
  await edit.getByRole('textbox', { name: 'Price each' }).fill('1,500');
  await expect(edit.getByText('₦500 over the estimate of ₦1,000')).toBeVisible();
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(row('mugs')).toContainText('₦500 over the estimate of ₦1,000');
  for (const item of ['mugs', 'fans']) {
    await choose(page, `${prefix} ${item}`, 'Delete');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await expect(row(item)).toHaveCount(0);
  }
});

test('the form and the comparison can be used by everyone', async ({ page }) => {
  await open(page);
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  };
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(drawer(page, 'Compare two options')).toBeVisible();
  await page.waitForTimeout(600);
  await check();
  await page.keyboard.press('Escape');
  await choose(page, 'Food for guests', 'Edit');
  await expect(drawer(page, 'Edit calculation')).toBeVisible();
  await page.waitForTimeout(600);
  await check();
});
