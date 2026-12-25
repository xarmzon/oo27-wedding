import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the sample money and run at the same time, so each test that changes
// something adds its own expense, and deletes it.
const drawer = (page: Page, name: string) => page.getByRole('dialog', { name });

async function open(page: Page, search = '') {
  await page.goto(`/admin/money${search}`);
  await expect(page.locator('main').getByText(/paid/i).first()).toBeVisible({ timeout: 20_000 });
}

const row = (page: Page, name: string) =>
  page.locator('main').locator('tr, li').filter({ hasText: name });

async function choose(page: Page, name: string, item: string | RegExp) {
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

async function pick(page: Page, form: ReturnType<typeof drawer>, label: string, option: string) {
  await form.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('the overview shows what is spent, what is due and who paid', async ({ page }) => {
  await open(page);
  const main = page.locator('main');
  for (const label of ['Planned', 'Paid', 'Still to pay', 'Came in from aso-ebi']) {
    await expect(main.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expect(main.getByRole('listitem').filter({ hasText: 'Live band' })).toContainText(
    'Overdue',
  );
  await expect(main.getByText(/is still due by the wedding on 26 Jun 2027/)).toBeVisible();
  await expect(main.getByRole('group', { name: /^Money by month/ })).toBeVisible();
  await expect(main.getByRole('meter', { name: 'Groom’s family' })).toBeVisible();
  await expect(main.getByText('Clothes is ₦160,000 over its budget.')).toBeVisible();
  await page.getByRole('link', { name: 'See everything to pay' }).click();
  await expect(page.getByRole('button', { name: /^To pay/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('an expense is added, paid in parts and deleted, with Undo', async ({ page, isMobile }) => {
  test.slow();
  const name = isMobile ? 'Phone cake' : 'Desktop cake';
  await open(page, '?tab=expenses');
  await page.getByRole('button', { name: 'Add expense' }).click();
  const form = drawer(page, 'Add expense');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form.getByText('Choose a category', { exact: true }).last()).toBeVisible();

  await form.getByLabel('What is it?').fill(name);
  await form.getByText('Bride', { exact: true }).click();
  await pick(page, form, 'Category', 'Clothes');
  await form.getByLabel('Quantity').fill('3');
  await form.getByLabel('Price each').fill('50000');
  const outcome = form.getByRole('status').filter({ hasText: 'Total' });
  await expect(outcome).toContainText('₦150,000');
  await expect(outcome).toContainText(/Clothes₦[\d,]+ over budget/);
  await expect(outcome).toContainText(/Bride₦[\d,]+ left in the budget/);
  await form.getByLabel('Vendor’s phone').fill('0803 123 4567');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await expect(row(page, name)).toContainText('Not paid');

  await choose(page, name, 'Record payment');
  const pay = drawer(page, 'Record payment');
  await expect(pay.getByText('This pays it in full')).toBeVisible();
  await pay.getByLabel('Amount').fill('60000');
  await expect(pay.getByText('₦90,000 will be left to pay')).toBeVisible();
  await pay.getByRole('button', { name: 'Record payment' }).click();
  await expect(pay.getByText('Choose who paid', { exact: true }).last()).toBeVisible();
  await pick(page, pay, 'Who paid?', 'Bride’s family');
  await pay.getByRole('button', { name: 'Record payment' }).click();
  await expect(pay).toBeHidden();
  await expect(row(page, name)).toContainText('Part paid');
  await expect(row(page, name)).toContainText('₦90,000 left');

  await choose(page, name, 'See payments (1)');
  const payments = drawer(page, 'Payments');
  await payments.getByRole('button', { name: /^Edit ₦60,000/ }).click();
  const edit = drawer(page, 'Edit payment');
  await edit.getByLabel('Amount').fill('150000');
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(edit).toBeHidden();
  await expect(row(page, name)).toContainText('₦150,000 paid');

  await choose(page, name, 'See payments (1)');
  await payments.getByRole('button', { name: /^Delete ₦150,000/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, name)).toContainText('Not paid');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row(page, name)).toContainText('₦150,000 paid');

  await choose(page, name, 'Mark as bought');
  await expect(row(page, name).getByText('Bought', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await expect(page.getByRole('menuitem', { name: /WhatsApp/ })).toHaveAttribute(
    'href',
    'https://wa.me/2348031234567',
  );
  await page.keyboard.press('Escape');

  await choose(page, name, 'Delete');
  const question = page.getByRole('alertdialog');
  await expect(question).toContainText('with the ₦150,000 paid for it');
  await question.getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, name)).toHaveCount(0);
});

test('the list can be searched, filtered, sorted and exported', async ({ page }) => {
  await open(page, '?tab=expenses');
  await page.getByRole('searchbox', { name: 'Search' }).fill('sample band');
  await expect(row(page, 'Live band')).toBeVisible();
  await expect(row(page, 'Reception hall')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('button', { name: /^Overdue/ }).click();
  await expect(row(page, 'Live band')).toBeVisible();
  await expect(row(page, 'Reception hall')).toHaveCount(0);
  await page.reload();
  await expect(row(page, 'Live band')).toBeVisible({ timeout: 20_000 });

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const file = await readFile(await (await download).path(), 'utf8');
  expect(file).toContain('Live band,Wedding,Music and MC,Sample Band');

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('combobox', { name: 'Sort by' }).click();
  await page.getByRole('option', { name: 'Highest price' }).click();
  await expect(row(page, 'Food for guests').first()).toBeVisible();
  await expect(page.locator('main').locator('tbody tr, ul > li').first()).toContainText(
    'Food for guests',
  );
});

test('budgets say what is left, what is nearly gone and what is over', async ({ page }) => {
  await open(page, '?tab=budgets');
  const main = page.locator('main');
  const budget = (label: string) =>
    main
      .getByRole('listitem')
      .filter({ has: page.getByRole('meter', { name: label, exact: true }) });
  await expect(budget('Clothes')).toContainText('₦160,000 over budget');
  await expect(budget('Venue')).toContainText('₦100,000 left, nearly used up');
  await expect(main.getByText(/add up to ₦9,500,000. That is ₦500,000 more/)).toBeVisible();

  await page.getByRole('button', { name: 'Edit budgets' }).click();
  const form = drawer(page, 'Budgets');
  await expect(
    form.getByText('These add up to ₦500,000 more than the whole wedding.'),
  ).toBeVisible();
  await form.getByLabel('The whole wedding').fill('9,500,000');
  await expect(form.getByText(/These add up to/)).toHaveCount(0);
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toBeHidden();
});

test('a budget is set and taken away', async ({ page, isMobile }) => {
  const label = isMobile ? 'Transport' : 'Places to stay';
  const save = async (amount: string) => {
    await page.getByRole('button', { name: 'Edit budgets' }).click();
    const form = drawer(page, 'Budgets');
    await form.getByLabel(label).fill(amount);
    await form.getByRole('button', { name: 'Save budgets' }).click();
    await expect(form).toBeHidden();
  };
  await open(page, '?tab=budgets');
  await save('250000');
  await expect(page.locator('main').getByText('₦0 planned of ₦250,000')).toBeVisible();
  await save('');
  await expect(page.locator('main').getByText('₦0 planned of ₦250,000')).toHaveCount(0);
});
