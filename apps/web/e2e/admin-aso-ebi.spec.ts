import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the sample orders and run at the same time, so each test that changes an
// order has its own, and puts it back.
const orderFor = (isMobile: boolean, desktop: string, phone: string) =>
  isMobile ? phone : desktop;

async function openOrders(page: Page, name = '') {
  await page.goto(`/admin/aso-ebi${name && `?q=${encodeURIComponent(name)}`}`);
  await expect(page.getByText(/paid of/)).toBeVisible({ timeout: 20_000 });
}

const row = (page: Page, name: string) =>
  page.locator('main').locator('tr, li').filter({ hasText: name });

async function choose(page: Page, name: string, item: string) {
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

/** The card on a phone has a button for the next step. The table has it in the menu. */
async function takeStep(page: Page, name: string, step: string, isMobile: boolean) {
  if (isMobile) await row(page, name).getByRole('button', { name: step }).click();
  else await choose(page, name, step);
}

const badge = (page: Page, name: string) => row(page, name).locator('[data-slot="badge"]');

test('orders can be filtered by status and package, then cleared', async ({ page }) => {
  await openOrders(page);
  await page.getByRole('button', { name: /^Collected/ }).click();
  await expect(row(page, 'Femi Eze')).toBeVisible();
  await expect(row(page, 'Ada Danjuma')).toBeHidden();
  await page.getByRole('combobox', { name: 'Package' }).click();
  await page.getByRole('option', { name: 'Gele or fila only' }).click();
  await expect(row(page, 'Femi Eze')).toBeHidden();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(row(page, 'Ada Danjuma')).toBeVisible();
});

test('a mistake can be corrected, and payments add up until the order is paid', async ({
  page,
  isMobile,
}) => {
  const name = orderFor(isMobile, 'Ada Danjuma', 'Chidi Bello');
  await openOrders(page, name);

  await choose(page, name, 'Edit');
  const edit = page.getByRole('dialog', { name: 'Edit order' });
  await edit.getByLabel('Paid so far').fill('0');
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(edit).toBeHidden();
  await expect(row(page, name)).toContainText('Reserved');

  const drawer = page.getByRole('dialog', { name: 'Record payment' });
  const openPayment = () => takeStep(page, name, 'Record payment', isMobile);
  const save = () => drawer.getByRole('button', { name: 'Record payment' }).click();

  await openPayment();
  await drawer.getByLabel('Amount').fill('0');
  await save();
  await expect(drawer.getByText('Enter more than ₦0')).toBeVisible();
  await expect(drawer.getByLabel('Amount')).toBeFocused();
  await drawer.getByLabel('Amount').fill('1000');
  await expect(drawer.getByLabel('Amount')).toHaveValue('1,000');
  await expect(drawer.getByText(/will be left to pay/)).toBeVisible();
  await save();
  await expect(drawer).toBeHidden();
  await expect(row(page, name)).toContainText('₦1,000');

  await openPayment();
  await expect(drawer.getByText('This pays the order in full')).toBeVisible();
  await save();
  await expect(badge(page, name)).toHaveText('Paid');
});

test('a number can be edited in the middle', async ({ page, isMobile }) => {
  const name = orderFor(isMobile, 'Tolu Adeyemi', 'Wisdom Balogun');
  await openOrders(page, name);
  await takeStep(page, name, 'Record payment', isMobile);
  const amount = page.getByRole('dialog', { name: 'Record payment' }).getByLabel('Amount');
  await amount.fill('45000');
  await amount.evaluate((input: HTMLInputElement) => input.setSelectionRange(1, 1));
  await amount.pressSequentially('12');
  await expect(amount).toHaveValue('4,125,000');
});

test('an order moves to the next step, and Undo puts it back', async ({ page, isMobile }) => {
  const name = orderFor(isMobile, 'Bisi Ojo', 'Kemi Lawal');
  await openOrders(page, name);
  await takeStep(page, name, 'Mark ready', isMobile);
  await expect(badge(page, name)).toHaveText('Ready');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(badge(page, name)).toHaveText('Paid');
});

test('an order can be cancelled and reopened', async ({ page, isMobile }) => {
  const name = orderFor(isMobile, 'Tolu Adeyemi', 'Wisdom Balogun');
  await openOrders(page, name);
  await choose(page, name, 'Cancel order');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
  await expect(row(page, name)).toContainText('Cancelled');
  await takeStep(page, name, 'Reopen order', isMobile);
  await expect(row(page, name)).toContainText('Reserved');
});

test('the WhatsApp message is filled in with what they owe', async ({ page, isMobile }) => {
  const name = orderFor(isMobile, 'Tolu Adeyemi', 'Wisdom Balogun');
  await openOrders(page, name);
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  const link = page.getByRole('menuitem', { name: 'Message on WhatsApp' });
  await expect(link).toHaveAttribute('href', /^https:\/\/wa\.me\/\d+\?text=/);
  const text = new URL((await link.getAttribute('href')) ?? '').searchParams.get('text');
  expect(text).toContain(`Hello ${name}`);
  expect(text).toContain('31 Mar 2027');
  expect(text).not.toMatch(/[{}]/);
});

test('orders can be exported', async ({ page }) => {
  await openOrders(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toMatch(/^aso-ebi-orders-\d{4}-\d\d-\d\d\.csv$/);
});

test('a package can be added, moved, hidden and deleted', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Both sizes would reorder the same list at once.');
  const name = `Test cap ${Date.now()}`;
  await page.goto('/admin/aso-ebi?tab=packages');
  await page.getByRole('button', { name: 'Add package' }).click({ timeout: 20_000 });
  const drawer = page.getByRole('dialog', { name: 'Add package' });
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer.getByText('Enter an amount')).toBeVisible();
  await drawer.getByLabel('Name').fill(name);
  await drawer.getByLabel('Description').fill('A plum cap');
  await drawer.getByLabel('Price').fill('5000');
  await drawer.getByRole('textbox', { name: 'Colour 1', exact: true }).fill('#4A1A33');
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer).toBeHidden();

  const packages = page.getByRole('listitem').filter({ has: page.getByRole('heading') });
  await expect(packages.last()).toContainText(name);
  await page.getByRole('button', { name: `Move ${name} up`, exact: true }).click();
  await expect(packages.last()).not.toContainText(name);
  await choose(page, name, 'Hide from the site');
  await expect(packages.filter({ hasText: name })).toContainText('Hidden');
  await choose(page, name, 'Delete');
  await expect(packages.filter({ hasText: name })).toBeHidden();
});

test('the summary shows the money and the deadline', async ({ page }) => {
  await page.goto('/admin/aso-ebi?tab=summary');
  await expect(page.getByText('Units reserved')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/^Orders close(d)? on/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gele or fila only' })).toBeVisible();
});
