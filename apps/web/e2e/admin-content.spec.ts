import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the content and run at the same time, so each uses its own items, and
// puts back what it changed.

const row = (page: Page, text: string) => page.locator('main li').filter({ hasText: text });

async function open(page: Page, block: string) {
  await page.goto(`/admin/content/${block}`);
  await expect(page.locator('main li').first()).toBeVisible({ timeout: 20_000 });
}

test('the overview leads to each part and back', async ({ page }) => {
  await page.goto('/admin/content');
  const squad = page.locator('main').getByRole('link', { name: /^Squad/ });
  await expect(squad).toContainText('placeholder', { timeout: 20_000 });
  await squad.click();
  await expect(page.getByRole('heading', { level: 2, name: 'Squad' })).toBeVisible();
  await expect(row(page, 'Best man')).toContainText('Placeholder');
  await page.getByRole('link', { name: 'Back to all content' }).click();
  await expect(squad).toBeVisible();
});

test('a whole section can be turned off and on, and keeps its cards', async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    'There is one switch for each section, and phones would change it at the same time.',
  );
  await open(page, 'squad');
  const show = page.getByRole('switch', { name: 'Show “Squad” on the site' });
  await expect(show).toBeChecked();
  const saved = page.waitForResponse((response) => response.request().method() === 'POST');
  await show.click();
  await saved;
  await expect(page.getByText('Guests won’t see the section.')).toBeVisible();
  await expect(row(page, 'Best man')).toBeVisible();

  const card = page.locator('main').getByRole('link', { name: /^Squad/ });
  await page.getByRole('link', { name: 'Back to all content' }).click();
  await expect(card).toContainText('Hidden');
  await page.reload();
  await expect(card).toContainText('Hidden', { timeout: 20_000 });

  await card.click();
  await show.click();
  await expect(show).toBeChecked();
  await page.getByRole('link', { name: 'Back to all content' }).click();
  await expect(card).not.toContainText('Hidden');
});

test('one card can be hidden in the parts that open or lead somewhere', async ({
  page,
  isMobile,
}) => {
  const cards = isMobile
    ? [
        ['memories', 'The phone number'],
        ['colours', 'Guests'],
      ]
    : [
        ['story', 'The first hello'],
        ['moments', 'Her birthday'],
        ['travel', 'From Ibadan'],
      ];
  for (const [block = '', name = ''] of cards) {
    await open(page, block);
    await page.getByRole('button', { name: `Hide from the site: ${name}` }).click();
    await expect(row(page, name).getByText('Hidden')).toBeVisible();
    await page.reload();
    await expect(row(page, name).getByText('Hidden')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: `Show on the site: ${name}` }).click();
    await expect(row(page, name).getByText('Hidden')).toHaveCount(0);
  }
});

test('an unknown part goes back to the overview', async ({ page }) => {
  await page.goto('/admin/content/nope');
  await expect(page).toHaveURL(/\/admin\/content$/, { timeout: 20_000 });
});

test('a question can be added, edited, hidden and deleted', async ({ page, isMobile }) => {
  const question = `Is there parking on ${isMobile ? 'phones' : 'desktops'}?`;
  const edited = question.replace('Is there', 'Will there be');
  await open(page, 'faq');

  await page.getByRole('button', { name: 'Add question' }).click();
  const add = page.getByRole('dialog', { name: 'Add question' });
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add.getByText('Enter an answer')).toBeVisible();
  await add.getByLabel('Question').fill(question);
  await add.getByLabel('Answer').fill('[To confirm]');
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add).toBeHidden();
  await expect(row(page, question)).toContainText('Placeholder');

  await page.getByRole('button', { name: `Edit ${question}` }).click();
  const edit = page.getByRole('dialog', { name: 'Edit question' });
  await edit.getByLabel('Question').fill(edited);
  await edit.getByLabel('Answer').fill('Yes, beside the hall.');
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(edit).toBeHidden();
  await expect(row(page, edited)).not.toContainText('Placeholder');

  const choose = async (action: string) => {
    await page.getByRole('button', { name: `More for ${edited}` }).click();
    await page.getByRole('menuitem', { name: action }).click();
  };
  await page.getByRole('button', { name: `Hide from the site: ${edited}` }).click();
  await expect(row(page, edited)).toContainText('Hidden');
  await page.getByRole('button', { name: `Show on the site: ${edited}` }).click();
  await expect(row(page, edited)).not.toContainText('Hidden');

  await choose('Delete');
  await expect(row(page, edited)).toBeHidden();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row(page, edited)).toBeVisible();
  await choose('Delete');
  await expect(row(page, edited)).toBeHidden();
});

// A move saves the order of the whole list, so desktop and phone each need their own.
test('an item can be moved, and stays there', async ({ page, isMobile }) => {
  const [block, name] = isMobile ? ['moments', 'Sunday best'] : ['notes', 'Laugh often'];
  await open(page, block);
  const place = () =>
    page
      .locator('main li')
      .evaluateAll((rows, text) => rows.findIndex((li) => li.textContent?.includes(text)), name);
  const before = await place();
  for (const [direction, expected] of [
    ['up', before - 1],
    ['down', before],
    ['to the top', 0],
    ['to the bottom', isMobile ? 5 : 11],
  ] as const) {
    const saved = page.waitForResponse((response) => response.request().method() === 'POST');
    await page.getByRole('button', { name: new RegExp(`^Move ${name}.* ${direction}$`) }).click();
    await saved;
    await open(page, block);
    expect(await place()).toBe(expected);
  }
});

test('the vault shows what is open on a date', async ({ page }) => {
  await open(page, 'memories');
  await page.getByLabel('Preview as of').fill('2027-01-25');
  await expect(page.getByText('Guests can open 1 of 6 on that day.')).toBeVisible();
  await expect(row(page, 'The night class')).toContainText('Locked');
  await page.getByLabel('Preview as of').fill('2027-01-26');
  await expect(row(page, 'The night class')).toContainText('Open');
  await expect(page.getByText('Guests can open 2 of 6 on that day.')).toBeVisible();
});

test('a memory can open at another time', async ({ page, isMobile }) => {
  const [title, day] = isMobile ? ['Study days', '26 Mar 2027'] : ['The proposal', '26 Apr 2027'];
  await open(page, 'memories');
  for (const time of ['09:30', '00:00']) {
    await page.getByRole('button', { name: `Edit ${title}` }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByLabel('Opens at').fill(time);
    await drawer.getByRole('button', { name: 'Save' }).click();
    await expect(drawer).toBeHidden();
    await expect(row(page, title)).toContainText(`Opens ${day}, ${time}`);
  }
});

test('a colour needs a real code, and at least one', async ({ page }) => {
  await open(page, 'colours');
  await page.getByRole('button', { name: 'Edit Guests' }).click();
  const drawer = page.getByRole('dialog', { name: 'Edit colour' });
  await drawer.getByRole('textbox', { name: 'Colour 1', exact: true }).fill('blue');
  await expect(drawer.getByText('Use a colour code such as #D8BE93')).toBeVisible();
  await drawer.getByRole('button', { name: 'Remove colour 1' }).click();
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer.getByText('Add a colour')).toBeVisible();
  await drawer.getByRole('button', { name: 'Add colour' }).click();
  await expect(drawer.getByRole('textbox', { name: 'Colour 1', exact: true })).toBeVisible();
  await drawer.getByRole('button', { name: 'Cancel' }).click();
});

test('travel keeps its tab after a reload', async ({ page }) => {
  await open(page, 'travel');
  await page.getByRole('button', { name: 'Where to stay' }).click();
  await expect(row(page, 'Short-let apartments')).toBeVisible();
  await page.reload();
  await expect(row(page, 'Short-let apartments')).toBeVisible({ timeout: 20_000 });
  await expect(row(page, 'From Ibadan')).toBeHidden();
});

test('no part scrolls sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const block of ['story', 'squad', 'travel', 'memories', 'notes']) {
    await open(page, block);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, block).toBe(0);
  }
});
