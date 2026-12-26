import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the sample data and run at the same time, so each test adds its own card,
// and deletes what it made.
const drawer = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });
const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });

async function choose(page: Page, name: string, item: string) {
  await page.getByRole('button', { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
}

const confirm = (page: Page, name: string) =>
  page.getByRole('alertdialog').getByRole('button', { name }).click();

/** A groom card, because his expenses need no category. */
async function addCard(page: Page, name: string) {
  await page.goto('/admin/board');
  await expect(page.getByRole('article').first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Add card' }).click();
  const form = drawer(page, 'Add card');
  await form.getByRole('textbox', { name: 'What has to be done?' }).fill(name);
  await form.getByRole('radio', { name: 'groom' }).click();
  await form.getByLabel('Due').fill('2027-05-20');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(card(page, name)).toBeVisible();
}

async function deleteCard(page: Page, name: string) {
  await choose(page, name, 'Delete');
  await confirm(page, 'Delete');
  await expect(card(page, name)).toHaveCount(0);
}

async function deleteExpense(page: Page, name: string) {
  await page.goto('/admin/money?tab=expenses');
  await expect(page.getByRole('button', { name: `Actions for ${name}` })).toBeVisible({
    timeout: 20_000,
  });
  await choose(page, name, 'Delete');
  await confirm(page, 'Delete');
  await expect(page.getByRole('button', { name: `Actions for ${name}` })).toHaveCount(0);
}

test('an expense is added from a card, paid there, and asked about when it is done', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const name = isMobile ? 'Phone shoes' : 'Desktop shoes';
  await addCard(page, name);
  await choose(page, name, 'Add expense');
  const form = drawer(page, 'Add expense');
  await expect(form).toContainText(`It goes on the card “${name}”.`);
  await expect(form.getByRole('textbox', { name: 'What is it?' })).toHaveValue(name);
  await expect(form.getByRole('radio', { name: 'groom' })).toBeChecked();
  await expect(form.getByLabel('Pay by', { exact: true })).toHaveValue('2027-05-20');
  await form.getByRole('textbox', { name: 'Price each' }).fill('5,000');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await expect(card(page, name)).toContainText('₦5,000 to pay');

  await page.getByRole('link', { name }).click();
  const view = drawer(page, name);
  await view.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Record payment' }).click();
  const pay = drawer(page, 'Record payment');
  await pay.getByRole('textbox', { name: 'Amount' }).fill('2,000');
  await pay.getByRole('combobox', { name: 'Who paid?' }).click();
  await page.getByRole('option', { name: 'Bride’s family', exact: true }).click();
  await pay.getByRole('button', { name: 'Record payment' }).click();
  await expect(view).toBeVisible();
  await expect(view).toContainText('Still to pay₦3,000');

  await view.getByRole('button', { name: 'Move to…' }).click();
  await page.getByRole('menuitem', { name: 'Done' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('₦3,000 is still to pay');
  await confirm(page, 'Leave it where it is');
  await expect(view.getByText('To do', { exact: true })).toBeVisible();
  await view.getByRole('button', { name: 'Close' }).click();
  await expect(view).toBeHidden();

  await deleteCard(page, name);
  await deleteExpense(page, name);
});

test('a calculation on a card becomes an expense on it, and can be taken off', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const name = isMobile ? 'Phone suit' : 'Desktop suit';
  await addCard(page, name);
  await page.getByRole('link', { name }).click();
  const view = drawer(page, name);
  await view.getByRole('button', { name: 'Add money' }).click();
  await page.getByRole('menuitem', { name: 'New calculation' }).click();
  const form = drawer(page, 'Add calculation');
  await form.getByRole('textbox', { name: 'What is it?' }).fill('Cloth');
  await form.getByRole('textbox', { name: 'Price each' }).fill('7,000');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(view).toContainText('Calculated: ₦7,000');
  await view.getByRole('button', { name: 'Add to expenses' }).click();
  await page.getByRole('menuitem', { name: 'All as one expense' }).click();
  const expenses = view.getByRole('list', { name: 'Expenses' });
  await expect(expenses).toContainText('₦7,000 left');

  await expenses.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Take off this card' }).click();
  await expect(expenses).toHaveCount(0);
  await view.getByRole('button', { name: 'Add money' }).click();
  await page.getByRole('menuitem', { name: 'Choose one you already have' }).click();
  const picker = drawer(page, 'Choose what to put on the card');
  await picker.getByRole('searchbox', { name: 'Search' }).fill(name);
  await picker.getByRole('button', { name: `Add ${name} to the card (expense)` }).click();
  await expect(picker.getByText('Nothing matches what you’re looking for.')).toBeVisible();
  await picker.getByRole('button', { name: 'Back to the card' }).click();
  await expect(expenses).toContainText('₦7,000 left');
  await view.getByRole('button', { name: 'Close' }).click();

  await page.goto('/admin/money?tab=expenses');
  await page.getByRole('button', { name: `Actions for ${name}` }).click({ timeout: 20_000 });
  await page.getByRole('menuitem', { name: 'Open its card' }).click();
  await expect(view).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Escape');
  await deleteCard(page, name);
  await deleteExpense(page, name);
  await page.goto('/admin/calculations');
  await expect(card(page, name)).toBeVisible({ timeout: 20_000 });
  await choose(page, name, 'Delete');
  await confirm(page, 'Delete');
  await expect(card(page, name)).toHaveCount(0);
});

test('the analysis adds up the columns and the estimates', async ({ page }) => {
  await page.goto('/admin/board?tab=analysis');
  await expect(page.getByText('still to pay waits in Blocked')).toHaveCount(0);
  await expect(page.getByText('Not on a card')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/^Estimated ₦[\d,]+, now ₦[\d,]+:/)).toBeVisible();
  await expect(page.getByRole('group', { name: /^Money by month/ })).toBeVisible();
});

test('a card with money can be used by everyone', async ({ page }) => {
  await page.goto('/admin/board?status=in_review');
  await page.getByRole('link', { name: 'Choose the hall' }).click({ timeout: 20_000 });
  await expect(drawer(page, 'Choose the hall')).toContainText('Reception hall');
  await page.waitForTimeout(600);
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  };
  await check();
  await page.getByRole('button', { name: 'Add money' }).click();
  await page.getByRole('menuitem', { name: 'Choose one you already have' }).click();
  await expect(drawer(page, 'Choose what to put on the card')).toBeVisible();
  await page.waitForTimeout(600);
  await check();
});
