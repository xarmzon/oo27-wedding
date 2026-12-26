import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the sample data and run at the same time, so each test that changes
// something adds its own card or note, and deletes what it made.
const drawer = (page: Page, name: string) => page.getByRole('dialog', { name });
const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
const column = (page: Page, name: string) => page.getByRole('region', { name });

async function open(page: Page, path = '') {
  await page.goto(`/admin/board${path}`);
  await expect(page.getByRole('article').first()).toBeVisible({ timeout: 20_000 });
}

/** A phone shows one column at a time. */
async function show(page: Page, isMobile: boolean, name: string) {
  if (isMobile) await page.getByRole('button', { name: new RegExp(`^${name} \\d`) }).click();
}

async function choose(page: Page, name: string, item: string) {
  await page.getByRole('button', { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
}

async function remove(page: Page, name: string) {
  await choose(page, name, 'Delete');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(card(page, name)).toHaveCount(0);
}

async function add(page: Page, name: string) {
  await page.getByRole('button', { name: 'Add card' }).click();
  const form = drawer(page, 'Add card');
  await form.getByRole('textbox', { name: 'What has to be done?' }).fill(name);
  return form;
}

test('a card is added, ticked off and moved along', async ({ page, isMobile }) => {
  test.slow();
  const name = isMobile ? 'Phone cake' : 'Desktop cake';
  await open(page);
  const form = await add(page, name);
  await form.getByRole('combobox', { name: 'Who does it?' }).click();
  await page.getByRole('option', { name: 'Someone else' }).click();
  await form.getByRole('textbox', { name: 'Their name' }).fill('Sample aunt');
  await form.getByRole('radio', { name: 'high' }).click();
  await form.getByRole('button', { name: 'Add step' }).click();
  await expect(form.getByRole('textbox', { name: 'Step 1' })).toBeFocused();
  await page.keyboard.type('Taste three');
  await page.keyboard.press('Enter');
  await expect(form.getByRole('textbox', { name: 'Step 2' })).toBeFocused();
  await page.keyboard.type('Order one');
  await page.keyboard.press('Enter');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await expect(card(page, name)).toContainText('High priority');
  await expect(card(page, name)).toContainText('0 of 2 done');
  await expect(card(page, name)).toContainText('Sample aunt');

  await page.getByRole('link', { name }).click();
  const view = drawer(page, name);
  await view.getByRole('checkbox', { name: 'Taste three' }).click();
  await expect(view).toContainText('1 of 2 done');
  await view.getByRole('button', { name: 'Move to…' }).click();
  await page.getByRole('menuitem', { name: 'In progress' }).click();
  await expect(view.getByText('In progress', { exact: true })).toBeVisible();
  await view.getByRole('button', { name: 'Close' }).click();
  await expect(view).toBeHidden();
  await show(page, isMobile, 'In progress');
  await expect(card(page, name)).toContainText('1 of 2 done');

  await choose(page, name, 'Blocked');
  const block = drawer(page, 'Move to Blocked');
  await block.getByRole('button', { name: 'Move to Blocked' }).click();
  await expect(block.getByText('Say what it is waiting for')).toBeVisible();
  await block.getByRole('textbox', { name: 'What is it waiting for?' }).fill('The baker');
  await block.getByRole('button', { name: 'Move to Blocked' }).click();
  await expect(block).toBeHidden();
  await show(page, isMobile, 'Blocked');
  await expect(card(page, name)).toContainText('Waiting for: The baker');

  await choose(page, name, 'Done');
  await expect(page.getByText(`“${name}” moved to Done`)).toBeVisible();
  await page
    .getByRole('listitem')
    .filter({ hasText: `“${name}” moved to Done` })
    .getByRole('button', { name: 'Undo' })
    .click();
  await expect(card(page, name)).toContainText('Waiting for: The baker');
  await page.reload();
  await expect(card(page, name)).toContainText('Waiting for: The baker', { timeout: 20_000 });
  await remove(page, name);
});

test('a card is dragged to another column with a mouse', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones use the menu');
  // Playwright would scroll between the press and the first move, and then pick up another card.
  await page.setViewportSize({ width: 1280, height: 1600 });
  await open(page);
  const form = await add(page, 'Dragged card');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await card(page, 'Dragged card').dragTo(column(page, 'In review'));
  const moved = column(page, 'In review').getByRole('link', { name: 'Dragged card' });
  await expect(moved).toBeVisible();
  await card(page, 'Dragged card').dragTo(column(page, 'Blocked'));
  await expect(drawer(page, 'Move to Blocked')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(moved).toBeVisible();
  await remove(page, 'Dragged card');
});

test('the keyboard stays on a card that moves', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keyboard');
  await open(page);
  const form = await add(page, 'Keyboard card');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await page.getByRole('button', { name: 'Actions for Keyboard card' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'In progress' })).toBeFocused();
  await page.keyboard.press('Enter');
  const link = column(page, 'In progress').getByRole('link', { name: 'Keyboard card' });
  await expect(link).toBeFocused();
  await remove(page, 'Keyboard card');
});

test('cards are found by any word, and by who does them', async ({ page, isMobile }) => {
  await open(page);
  await page.getByRole('searchbox', { name: 'Search' }).fill('tailor');
  await show(page, isMobile, 'Blocked');
  await expect(card(page, 'Fit the wedding gown')).toBeVisible();
  await expect(card(page, 'Book a bus for family')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Search' }).fill('nothing like this');
  await page.getByRole('button', { name: 'Show every card' }).click();
  await expect(card(page, 'Book a bus for family')).toBeVisible();
  await page.getByRole('combobox', { name: 'Who does it' }).click();
  await page.getByRole('option', { name: 'Bride' }).click();
  await expect(card(page, 'Fit the wedding gown')).toBeVisible();
  await expect(card(page, 'Book a bus for family')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(card(page, 'Book a bus for family')).toBeVisible();
});

test('a note is written, pinned, found and made into a card', async ({ page, isMobile }) => {
  test.slow();
  const name = isMobile ? 'Phone idea' : 'Desktop idea';
  await open(page, '?tab=notes');
  await page.getByRole('button', { name: 'Write a note' }).click();
  const form = drawer(page, 'Write a note');
  await form.getByRole('textbox', { name: 'Note' }).fill(`${name}\nPaper lanterns`);
  await page.keyboard.press('Escape');
  await expect(form).toBeHidden();
  await page.getByRole('button', { name: 'Write a note' }).click();
  await expect(form.getByRole('textbox', { name: 'Note' })).toHaveValue(`${name}\nPaper lanterns`);
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
  await expect(card(page, name)).toContainText('Paper lanterns');
  await choose(page, name, 'Pin to the top');
  await expect(card(page, name)).toContainText('Pinned');
  await page.getByRole('searchbox', { name: 'Search' }).fill('LANTERNS');
  await expect(card(page, 'Questions for the hall')).toHaveCount(0);

  await choose(page, name, 'Make it a card');
  const made = drawer(page, 'Make a card from this note');
  await expect(made.getByRole('textbox', { name: 'What has to be done?' })).toHaveValue(name);
  await expect(made.getByRole('textbox', { name: 'Details' })).toHaveValue('Paper lanterns');
  await made.getByRole('button', { name: 'Save' }).click();
  await expect(made).toBeHidden();
  await expect(card(page, name)).toHaveCount(0);
  await page.getByRole('tab', { name: 'Board' }).click();
  await expect(card(page, name)).toBeVisible();
  await remove(page, name);
});

test('the dashboard shows what is late, and opens its card', async ({ page }) => {
  await page.goto('/admin');
  const due = page.getByRole('link', { name: /^Send the band their song list/ });
  await expect(due).toContainText('Overdue since', { timeout: 20_000 });
  await due.click();
  const view = drawer(page, 'Send the band their song list');
  await expect(view).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Escape');
  await expect(view).toBeHidden();
  await expect(page).not.toHaveURL(/card=/);
});

test('a card, its form and a note can be used by everyone', async ({ page }) => {
  test.slow();
  const check = async () => {
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  };
  await open(page, '?status=in_review');
  await page.getByRole('link', { name: 'Choose the hall' }).click();
  const view = drawer(page, 'Choose the hall');
  await expect(view).toBeVisible();
  await check();
  await view.getByRole('button', { name: 'Edit' }).click();
  await expect(drawer(page, 'Edit card')).toBeVisible();
  await check();
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Notes' }).click();
  await page.getByRole('button', { name: 'Questions for the hall', exact: true }).click();
  await expect(drawer(page, 'Edit note')).toBeVisible();
  await check();
});
