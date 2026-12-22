import { expect, type Page, test } from '@playwright/test';

// These use the sample guests, so run `pnpm db:seed:local` first. Desktop and phone share one
// database and run at the same time, so each test that changes a guest has its own.
const guestFor = (isMobile: boolean, desktop: string, phone: string) =>
  isMobile ? phone : desktop;

async function openGuests(page: Page, name = '') {
  await page.goto(name ? `/admin/guests?q=${encodeURIComponent(name)}` : '/admin/guests');
  await listLoaded(page);
}

const listLoaded = (page: Page) =>
  expect(page.getByText(/\d+ sign-ups?/)).toBeVisible({ timeout: 20_000 });

async function reload(page: Page) {
  await page.reload();
  await listLoaded(page);
}

const row = (page: Page, name: string) =>
  page.getByRole('row').or(page.getByRole('listitem')).filter({ hasText: name });

async function choose(page: Page, name: string, item: string) {
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: item }).or(menuRadio(page, item)).click();
}
async function pick(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option }).click();
}

const menuRadio = (page: Page, name: string) => page.getByRole('menuitemradio', { name });

test('a search narrows the list and survives a reload', async ({ page }) => {
  await openGuests(page);
  await page.getByRole('searchbox', { name: 'Search' }).fill('0003');
  await expect(row(page, 'Dami Okafor')).toBeVisible();
  await expect(row(page, 'Bisi Ojo')).toBeHidden();
  await reload(page);
  await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('0003');
  await expect(row(page, 'Dami Okafor')).toBeVisible();
});

test('a search with no match offers a way back', async ({ page }) => {
  await openGuests(page, 'nobody at all');
  await page.getByRole('button', { name: 'Show everyone' }).click();
  await expect(row(page, 'Bisi Ojo')).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
});

test('filters can be cleared', async ({ page }) => {
  await page.goto('/admin/guests?q=Dami&city=Lagos&status=declined');
  await listLoaded(page);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(row(page, 'Bisi Ojo')).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeHidden();
});

test('filters and sorting work', async ({ page, isMobile }) => {
  await openGuests(page);
  if (isMobile) await page.getByRole('button', { name: 'Filters' }).click();
  await pick(page, 'Coming from', 'Lagos');
  await expect(page).toHaveURL(/city=Lagos/);
  if (isMobile) {
    await pick(page, 'Sort by', 'Name, A to Z');
    await page.getByRole('button', { name: 'Show guests' }).click();
  } else {
    await page.getByRole('button', { name: 'Name' }).click();
    await expect(page.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  }
  await expect(page).toHaveURL(/sort=name/);
  await expect(row(page, 'Bisi Ojo')).toBeHidden();
});

test('an edit is checked, then saved', async ({ page, isMobile }) => {
  const name = guestFor(isMobile, 'Femi Eze', 'Kemi Lawal');
  // Their own number, so no other test sees it change.
  const phone = guestFor(isMobile, '+44 7700 900004', '+44 7700 900007');
  const note = `Seen at ${Date.now()}`;
  await openGuests(page, name);
  await choose(page, name, 'Edit');
  const drawer = page.getByRole('dialog', { name: 'Edit guest' });
  await drawer.getByLabel('People').fill('0');
  await drawer.getByLabel('Phone').fill('0803');
  await drawer.getByLabel('Note').fill(note);
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer.getByText('At least 1 person')).toBeVisible();
  await expect(drawer.getByText('Enter a full number')).toBeVisible();

  await drawer.getByLabel('People').fill('3');
  await drawer.getByLabel('Phone').fill(phone);
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer).toBeHidden();
  await reload(page);
  await expect(row(page, name)).toContainText(note);
});

test('a status change shows at once and stays', async ({ page, isMobile }) => {
  const name = guestFor(isMobile, 'Ada Danjuma', 'Dami Okafor');
  await openGuests(page, name);
  for (const status of ['Declined', 'Invited']) {
    await choose(page, name, status);
    await expect(page.getByText('Status changed').first()).toBeVisible();
    await expect(row(page, name)).toContainText(status);
  }
  await reload(page);
  await expect(row(page, name)).toContainText('Invited');
});

test('a deleted guest can be brought back', async ({ page, isMobile }) => {
  const name = guestFor(isMobile, 'Chidi Bello', 'Bisi Ojo');
  await openGuests(page, name);
  await choose(page, name, 'Delete');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, name)).toBeHidden();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row(page, name)).toBeVisible();
});

test('likely duplicates are shown side by side before merging', async ({ page }) => {
  await openGuests(page, 'Tolu Adeyemi');
  await choose(page, 'Tolu Adeyemi', 'Merge duplicates');
  const dialog = page.getByRole('alertdialog', { name: 'Merge into one guest?' });
  await expect(dialog.getByRole('listitem')).toHaveCount(2);
  await expect(dialog.getByText('(kept)')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
});

test('the list can be copied and exported', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openGuests(page);
  await page.getByRole('button', { name: 'Copy WhatsApp numbers' }).click();
  await expect(page.getByText(/\d+ numbers copied/)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^\+\d+\n\+\d+/);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toMatch(/^guests-\d{4}-\d\d-\d\d\.csv$/);
});

test('chosen guests get their own actions', async ({ page }) => {
  await openGuests(page);
  await page.getByRole('checkbox', { name: 'Select Bisi Ojo' }).click();
  const actions = page.getByRole('region', { name: 'Selected guests' });
  await expect(actions).toContainText('1 selected');
  await actions.getByRole('button', { name: 'Clear selection' }).click();
  await expect(actions).toBeHidden();
});
