import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the questions and run at the same time, so each adds its own, and
// deletes it afterwards.

const row = (page: Page, text: string) => page.locator('main li').filter({ hasText: text });

async function open(page: Page, tab: string) {
  await page.goto(`/admin/games?tab=${tab}`);
  await expect(page.getByRole('button', { name: 'Add question' })).toBeVisible({
    timeout: 20_000,
  });
}

async function choose(page: Page, name: string, action: string) {
  await page.getByRole('button', { name: `More for ${name}` }).click();
  await page.getByRole('menuitem', { name: action }).click();
}

test('a quiz question needs a right answer', async ({ page, isMobile }) => {
  const question = `Who cooks best on ${isMobile ? 'phones' : 'desktops'}?`;
  await open(page, 'quiz');
  await page.getByRole('button', { name: 'Add question' }).click();
  const add = page.getByRole('dialog', { name: 'Add question' });
  await add.getByLabel('Question').fill(question);
  await add.getByRole('textbox', { name: 'Answer 1' }).fill('Neither');
  await add.getByRole('textbox', { name: 'Answer 2' }).fill('Sayo');
  await add.getByRole('textbox', { name: 'Answer 3' }).fill('sayo');
  await add.getByLabel('After they answer').fill('You know it.');
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add.getByText('Two answers are the same')).toBeVisible();
  await expect(add.getByText('Mark the right answer')).toBeVisible();

  // The mark follows its answer when one above it goes.
  await add.getByRole('textbox', { name: 'Answer 3' }).fill('Kayode');
  await add.getByRole('radio', { name: 'Answer 3 is right' }).click();
  await add.getByRole('button', { name: 'Remove answer 1' }).click();
  await expect(add.getByRole('radio', { name: 'Answer 2 is right' })).toBeChecked();
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add).toBeHidden();
  await expect(row(page, question)).toContainText('Kayode (right answer)');

  await page.getByRole('button', { name: `Hide from the site: ${question}` }).click();
  await expect(row(page, question).getByText('Hidden')).toBeVisible();
  await choose(page, question, 'Delete');
  await expect(row(page, question)).toHaveCount(0);
});

test('a new “more likely” question has no votes to reset', async ({ page, isMobile }) => {
  const question = `…drop their ${isMobile ? 'phone' : 'laptop'}?`;
  await open(page, 'likely');
  await expect(row(page, '…be late to church?')).toContainText(/Sayo \d+%/);
  await page.getByRole('button', { name: 'Add question' }).click();
  const add = page.getByRole('dialog', { name: 'Add question' });
  await add.getByLabel('Who’s more likely to…').fill(question);
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add).toBeHidden();
  await expect(row(page, question)).toContainText('No votes yet');
  await choose(page, question, 'Delete');
  await expect(row(page, question)).toHaveCount(0);
});

test('setting an answer to a prediction keeps its options', async ({ page, isMobile }) => {
  const question = `Will it rain on ${isMobile ? 'phones' : 'desktops'}?`;
  await open(page, 'predictions');
  await page.getByRole('button', { name: 'Add question' }).click();
  const add = page.getByRole('dialog', { name: 'Add question' });
  await add.getByLabel('Question').fill(question);
  await add.getByRole('button', { name: 'Remove answer 3' }).click();
  await add.getByRole('textbox', { name: 'Answer 1' }).fill('Yes');
  await add.getByRole('textbox', { name: 'Answer 2' }).fill('No');
  await add.getByRole('button', { name: 'Add answer' }).click();
  await add.getByRole('textbox', { name: 'Answer 3' }).fill('A little');
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add).toBeHidden();

  const added = row(page, question);
  await added.getByRole('combobox', { name: 'Right answer' }).click();
  await page.getByRole('option', { name: 'No', exact: true }).click();
  await expect(added.getByText('No (the answer)')).toBeVisible();
  await expect(added.getByRole('button', { name: 'Reveal to guests' })).toHaveCount(0);

  await page.getByRole('button', { name: `Edit ${question}` }).click();
  const edit = page.getByRole('dialog', { name: 'Edit question' });
  await expect(edit.getByText('None can be removed now')).toBeVisible();
  await expect(edit.getByRole('button', { name: /^Remove answer/ })).toHaveCount(0);
  await edit.getByRole('button', { name: 'Cancel' }).click();
  await choose(page, question, 'Delete');
  await expect(row(page, question)).toHaveCount(0);
});

test('a question gets the full width of its card on a large phone', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.goto('/admin/games');
  const card = page.locator('main ol > li').first();
  await expect(card).toBeVisible({ timeout: 20_000 });
  const text = await card.getByRole('heading').boundingBox();
  const edit = await card.getByRole('button', { name: /^Edit / }).boundingBox();
  expect(text?.width).toBeGreaterThan(300);
  expect(edit?.y).toBeGreaterThan((text?.y ?? 0) + (text?.height ?? 0));
});
