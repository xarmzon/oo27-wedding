import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the sample data and run at the same time, so each test that changes
// something has its own item, and puts it back.
const itemFor = (isMobile: boolean, desktop: string, phone: string) => (isMobile ? phone : desktop);

const item = (page: Page, text: string) => page.locator('main li').filter({ hasText: text });

async function open(page: Page, search = '') {
  await page.goto(`/admin/moderation${search}`);
  await expect(page.locator('main').getByRole('listitem').first()).toBeVisible({ timeout: 20_000 });
}

test('a wish can be approved, and that can be undone', async ({ page, isMobile }) => {
  const name = itemFor(isMobile, 'Chidi', 'Kemi');
  await open(page);
  await page.getByRole('button', { name: `Approve the wish from ${name}` }).click();
  await expect(item(page, name)).toBeHidden();

  await page.getByRole('button', { name: /^Approved/ }).click();
  await expect(item(page, name)).toBeVisible();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(item(page, name)).toBeHidden();
  await page.getByRole('button', { name: /^Waiting/ }).click();
  await expect(item(page, name)).toBeVisible();
});

test('several wishes can be hidden together', async ({ page, isMobile }) => {
  const names = isMobile ? ['Femi', 'Dami'] : ['Tolu', 'Wisdom'];
  await open(page, '?status=approved');
  for (const name of names) {
    await page.getByRole('checkbox', { name: `Select the wish from ${name}` }).click();
  }
  await expect(page.getByText('2 wishes selected')).toBeVisible();
  await page.getByRole('button', { name: 'Hide 2 wishes' }).click();
  for (const name of names) await expect(item(page, name)).toBeHidden();
  await page.getByRole('button', { name: 'Undo' }).click();
  for (const name of names) await expect(item(page, name)).toBeVisible();
});

test('flagged wishes come first', async ({ page }) => {
  await open(page);
  await expect(page.locator('main li').first()).toContainText('Has a banned word');
});

test('a song’s spelling can be fixed', async ({ page, isMobile }) => {
  const title = itemFor(isMobile, 'Excess Love', 'Wait for Me');
  await open(page, '?tab=songs&status=approved');
  const rename = async (from: string, to: string) => {
    await page.getByRole('button', { name: `Edit ${from}`, exact: true }).click();
    const drawer = page.getByRole('dialog', { name: 'Edit song' });
    await drawer.getByLabel('Title').fill(to);
    await drawer.getByRole('button', { name: 'Save' }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('heading', { name: to, exact: true })).toBeVisible();
  };
  await rename(title, `${title} (fixed)`);
  await rename(`${title} (fixed)`, title);
});

test('merging offers the song with the most votes', async ({ page }) => {
  await open(page, '?tab=songs&status=approved');
  await page.getByRole('checkbox', { name: 'Select Assurance', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Merge' })).toBeHidden();
  await page.getByRole('checkbox', { name: 'Select Ada Ada', exact: true }).click();
  await page.getByRole('button', { name: 'Merge' }).click();
  const drawer = page.getByRole('dialog', { name: 'Merge 2 songs' });
  await expect(drawer.getByRole('combobox')).toContainText('Ada Ada');
  await drawer.getByRole('button', { name: 'Cancel' }).click();
  await expect(drawer).toBeHidden();
});

test('a score can be hidden and shown again', async ({ page, isMobile }) => {
  const name = itemFor(isMobile, 'Femi', 'Wisdom');
  await open(page, '?tab=leaderboard&game=puzzle');
  await page.getByRole('button', { name: `Hide ${name}` }).click();
  await expect(item(page, name)).toContainText('(hidden)');
  await page.getByRole('button', { name: `Show ${name}` }).click();
  await expect(item(page, name)).not.toContainText('(hidden)');
});

test('a word can be banned and allowed again', async ({ page, isMobile }) => {
  const word = itemFor(isMobile, 'zzdesktop', 'zzphone');
  await page.goto('/admin/moderation?tab=rules');
  const input = page.getByLabel('Word or phrase');
  await input.fill(word.toUpperCase(), { timeout: 20_000 });
  await page.getByRole('button', { name: 'Add word' }).click();
  await expect(input).toHaveValue('');
  await page.getByRole('button', { name: `Allow ${word}` }).click();
  await expect(page.getByRole('button', { name: `Allow ${word}` })).toBeHidden();
});

test('no tab scrolls sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  for (const name of [/^Wishes/, /^Songs/, 'Scores', 'Rules']) {
    const tab = page.getByRole('tab', { name });
    await expect(tab).toBeInViewport({ ratio: 1 });
    await tab.click();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  }
});
