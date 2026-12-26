import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function findProblems(page: Page, path: string) {
  await page.goto(`/admin/${path}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('main [data-slot="skeleton"]')).toHaveCount(0, { timeout: 20_000 });
  // A button that has just become usable is still fading in, and half-faded text has less contrast.
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => !(animation instanceof CSSTransition)),
  );
  const { violations } = await new AxeBuilder({ page }).include('body').analyze();
  return violations.map(({ id, nodes }) => `${path || 'dashboard'}: ${id} ${nodes[0]?.html}`);
}

const sections = {
  'the dashboard and guests': ['', 'guests'],
  'aso-ebi': ['aso-ebi', 'aso-ebi?tab=packages', 'aso-ebi?tab=summary'],
  money: ['money', 'money?tab=expenses', 'money?tab=budgets', 'calculations'],
  'the board and notes': ['board', 'board?tab=notes', 'board?tab=analysis'],
  moderation: ['moderation', 'moderation?tab=songs&status=approved', 'moderation?tab=leaderboard'],
  content: ['content', 'content/story', 'content/memories', 'content/travel', 'content/photos'],
  games: ['games', 'games?tab=puzzle', 'games?tab=likely', 'games?tab=predictions'],
  'settings, publish and activity': ['settings', 'publish', 'activity', 'moderation?tab=rules'],
};

for (const [name, paths] of Object.entries(sections)) {
  test(`${name} can be used by everyone`, async ({ page }) => {
    test.slow();
    const problems: string[] = [];
    for (const path of paths) problems.push(...(await findProblems(page, path)));
    expect(problems).toEqual([]);
  });
}
