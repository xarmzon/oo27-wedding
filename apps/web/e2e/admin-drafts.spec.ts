import { expect, type Page, test } from '@playwright/test';

// Nothing here is saved, except where a test says so. Those use a question of their own.
const form = (page: Page) => page.getByRole('dialog');
const kept = (page: Page) => form(page).getByText('This is what you typed last time');

async function addQuestion(page: Page) {
  await page.getByRole('button', { name: 'Add question' }).click();
  await expect(form(page).getByRole('textbox', { name: 'Question' })).toBeVisible();
}

async function openQuestions(page: Page) {
  await page.goto('/admin/content/faq');
  await expect(page.getByRole('button', { name: 'Add question' })).toBeVisible({ timeout: 20_000 });
}

const question = (page: Page) => form(page).getByRole('textbox', { name: 'Question' });
const answer = (page: Page) => form(page).getByRole('textbox', { name: 'Answer' });

test('a form that closes by accident keeps what was typed, also after a reload', async ({
  page,
}) => {
  await openQuestions(page);
  await addQuestion(page);
  await expect(kept(page)).toHaveCount(0);
  await question(page).fill('Is there parking?');
  await page.keyboard.press('Escape');
  await expect(form(page)).toHaveCount(0);
  await expect(page.getByText('Not saved yet.')).toBeVisible();

  await addQuestion(page);
  await expect(question(page)).toHaveValue('Is there parking?');
  await expect(kept(page)).toBeVisible();
  await answer(page).fill('Yes, behind the hall.');

  await page.mouse.click(5, 5);
  await expect(form(page)).toHaveCount(0);
  await openQuestions(page);
  await addQuestion(page);
  await expect(answer(page)).toHaveValue('Yes, behind the hall.');

  await form(page).getByRole('button', { name: 'Start again' }).click();
  await expect(question(page)).toHaveValue('');
  await expect(kept(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await addQuestion(page);
  await expect(question(page)).toHaveValue('');
});

test('each record has its own draft, and one that didn’t change has none', async ({ page }) => {
  await openQuestions(page);
  const edit = page.getByRole('button', { name: /^Edit / });
  await edit.nth(0).click();
  await answer(page).fill('A new answer');
  await page.keyboard.press('Escape');
  await expect(form(page)).toHaveCount(0);

  await edit.nth(1).click();
  await expect(answer(page)).not.toHaveValue('A new answer');
  await expect(kept(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(form(page)).toHaveCount(0);

  await edit.nth(0).click();
  await expect(answer(page)).toHaveValue('A new answer');
});

test('Cancel drops the draft, and Undo brings it back', async ({ page }) => {
  await openQuestions(page);
  await addQuestion(page);
  await question(page).fill('Can I bring a friend?');
  await form(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(form(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await addQuestion(page);
  await expect(question(page)).toHaveValue('Can I bring a friend?');
  await form(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(form(page)).toHaveCount(0);
  await addQuestion(page);
  await expect(question(page)).toHaveValue('');
});

test('a save that fails keeps the form and the draft, and one that works drops it', async ({
  page,
  isMobile,
}) => {
  await openQuestions(page);
  await addQuestion(page);
  const text = `Is there a shuttle (${isMobile ? 'phone' : 'desktop'})?`;
  await question(page).fill(text);
  await answer(page).fill('From the church to the hall.');

  await page.route('**/_serverFn/**', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  );
  const save = form(page).getByRole('button', { name: 'Save' });
  await save.click();
  await expect(page.getByText('That didn’t save.').first()).toBeVisible();
  await expect(question(page)).toHaveValue(text);
  await openQuestions(page);
  await addQuestion(page);
  await expect(question(page)).toHaveValue(text);

  await page.unrouteAll();
  await save.click();
  await expect(form(page)).toHaveCount(0);
  await expect(page.getByText('Not saved yet.')).toHaveCount(0);
  await addQuestion(page);
  await expect(question(page)).toHaveValue('');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: `More for ${text}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByText(text, { exact: true })).toHaveCount(0);
});
