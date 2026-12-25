import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the sample money and run at the same time, so each test that changes
// something adds its own expense, and deletes it. It is always food: other tests read the totals of
// the budgets for decoration and the venue.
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
  await expect(main.getByText('Decoration is ₦100,000 over its budget.')).toBeVisible();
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
  await form.getByRole('radio', { name: 'Bride' }).click();
  await expect(form.getByRole('combobox', { name: 'Category' })).toHaveCount(0);
  await form.getByRole('radio', { name: 'Wedding' }).click();
  await pick(page, form, 'Category', 'Food');
  await form.getByLabel('Quantity').fill('3');
  await form.getByLabel('Price each').fill('50000');
  const outcome = form.getByRole('status').filter({ hasText: 'Total' });
  await expect(outcome).toContainText('₦150,000');
  await expect(outcome).toContainText(/Food₦[\d,]+ left in the budget/);
  await expect(outcome).toContainText(/Wedding₦[\d,]+ left in the budget/);
  await form.getByRole('textbox', { name: 'Vendor’s phone' }).fill('0803 123 4567');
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
  await page.getByRole('menuitem', { name: 'Delete' }).click();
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
  await expect(budget('Decoration')).toContainText('₦100,000 over budget');
  await expect(budget('Venue')).toContainText('₦100,000 left, nearly used up');
  await expect(main.getByText(/add up to ₦9,550,000. That is ₦550,000 more/)).toBeVisible();

  await page.getByRole('button', { name: 'Edit budgets' }).click();
  const form = drawer(page, 'Budgets');
  const sum = form.getByRole('status').filter({ hasText: 'Groom, bride and wedding' });
  await expect(sum).toContainText('₦9,550,000');
  await expect(sum).toContainText('₦550,000 more than the whole wedding');
  await form.getByRole('textbox', { name: 'The whole wedding' }).fill('9,550,000');
  await expect(sum).toContainText('Exactly the whole wedding');
  const categories = form.getByRole('status').filter({ hasText: 'Wedding, by category' });
  await expect(categories).toContainText('₦4,800,000');
  await form.getByRole('textbox', { name: 'Music and MC' }).fill('700000');
  await expect(categories).toContainText('₦5,500,000');
  await expect(categories).toContainText('₦2,000,000 of the Wedding budget still to share out');
  await expect(categories).toBeInViewport({ ratio: 1 });
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toBeHidden();
});

test('each budget says what belongs in it, with a tap, a hover or a key', async ({
  page,
  isMobile,
}) => {
  await open(page, '?tab=budgets');
  await page.getByRole('button', { name: 'Edit budgets' }).click();
  const form = drawer(page, 'Budgets');
  const about = (label: string) => form.getByRole('button', { name: `About “${label}”` });
  await expect(form.getByRole('button', { name: /^About “/ })).toHaveCount(20);

  const cake = page.getByText(/small chops, the cake/);
  if (isMobile) await about('Food').tap();
  else await about('Food').hover();
  await expect(cake).toBeVisible();
  await expect(cake).toBeInViewport({ ratio: 1 });
  if (isMobile) await form.getByText('Leave a box empty for no budget.').tap();
  else await page.mouse.move(5, 5);
  await expect(cake).toBeHidden();

  await about('Venue').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/The hall or grounds/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/The hall or grounds/)).toBeHidden();
  await expect(form).toBeVisible();
});

test('boxes that need explaining have a tip', async ({ page }) => {
  await open(page, '?tab=expenses');
  await page.getByRole('button', { name: 'Add expense' }).click();
  const tips = (name: string) => drawer(page, name).getByRole('button', { name: /^About “/ });
  await expect(tips('Add expense')).toHaveCount(5);
  await drawer(page, 'Add expense').getByRole('button', { name: 'Cancel' }).click();
  await choose(page, 'Live band', 'Record payment');
  await expect(tips('Record payment')).toHaveCount(2);
  await expect(drawer(page, 'Record payment')).toContainText('₦200,000 paid so far');
  await expect(drawer(page, 'Record payment')).toContainText('For a part payment');
});

test('an expense shows the budget of whoever and whatever is chosen', async ({ page }) => {
  await open(page, '?tab=expenses');
  await page.getByRole('button', { name: 'Add expense' }).click();
  const form = drawer(page, 'Add expense');
  const side = form.getByText(/^Budget: /).first();
  await expect(side).toContainText(/Budget: ₦7,500,000 · ₦[\d,]+ planned so far/);
  for (const person of ['Groom', 'Bride']) {
    await form.getByRole('radio', { name: person }).click();
    await expect(side).not.toContainText('₦7,500,000');
    await expect(side).toContainText(/Budget: ₦[\d,]+ · ₦[\d,]+ planned so far/);
  }
  await form.getByRole('radio', { name: 'Wedding' }).click();
  await pick(page, form, 'Category', 'Decoration');
  await expect(form.getByText(/^Budget: ₦[\d,]+ · ₦[\d,]+ planned so far$/)).toHaveCount(2);
  await pick(page, form, 'Category', 'Honeymoon');
  await expect(form.getByText('No budget set for Honeymoon yet')).toBeVisible();
});

test('a budget is set and taken away', async ({ page, isMobile }) => {
  const [label, amount] = isMobile ? ['Transport', '260,000'] : ['Places to stay', '250,000'];
  const shown = page.locator('main').getByText(`₦0 planned of ₦${amount}`);
  const save = async (typed: string) => {
    await page.getByRole('button', { name: 'Edit budgets' }).click();
    const form = drawer(page, 'Budgets');
    await form.getByRole('textbox', { name: label }).fill(typed);
    await form.getByRole('button', { name: 'Save budgets' }).click();
    await expect(form).toBeHidden();
  };
  await open(page, '?tab=budgets');
  await save(amount);
  await expect(shown).toBeVisible();
  await save('');
  await expect(shown).toHaveCount(0);
});
