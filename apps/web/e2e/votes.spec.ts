import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

type Vote = { id: string; choice: number; device: string };
type Revealed = Record<string, { answerIndex: number; votes: number[] }>;

/** Turnstile stops automated browsers, so this stands in for it. The votes are kept here too. */
async function setUp(page: Page, { refuse = false } = {}) {
  const sent: Vote[] = [];
  const server = { refuse, revealed: {} as Revealed };
  const votes: Record<string, [number, number]> = {};
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render: (_, options) => { setTimeout(() => options.callback('token')); return 'widget'; },
        remove: () => {},
      };`,
    }),
  );
  await page.route('/api/likely*', (route) => route.fulfill({ json: { votes } }));
  await page.route('/api/predictions*', (route) =>
    route.fulfill({ json: { revealed: server.revealed } }),
  );
  await page.route('/api/*/votes', (route) => {
    if (server.refuse) return route.fulfill({ status: 429, json: { error: 'tooMany' } });
    const vote: Vote = route.request().postDataJSON();
    sent.push(vote);
    if (route.request().url().includes('/predictions/')) {
      return route.fulfill({ json: { choice: vote.choice } });
    }
    // One other guest has voted for each of them.
    const pair = votes[vote.id] ?? [1, 1];
    pair[vote.choice === 0 ? 0 : 1] += 1;
    votes[vote.id] = pair;
    return route.fulfill({ json: { choice: vote.choice, votes: pair } });
  });
  await page.goto('/');
  return { sent, server };
}

async function openLikely(page: Page) {
  const likely = page.locator('#likely');
  await likely.scrollIntoViewIfNeeded();
  await expect(likely.getByRole('button').first()).toBeVisible({ timeout: 20_000 });
  return likely;
}

async function openPredictions(page: Page) {
  const predictions = page.locator('#predictions');
  await predictions.scrollIntoViewIfNeeded();
  await expect(predictions.getByRole('listitem').first()).toBeVisible({ timeout: 20_000 });
  return predictions;
}

const expectAccessible = async (page: Page, section: string) => {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => !(animation instanceof CSSTransition)),
  );
  const { violations } = await new AxeBuilder({ page }).include(section).analyze();
  expect(violations).toEqual([]);
};

test('a guest votes on every question, then someone else on the same phone', async ({ page }) => {
  const { sent } = await setUp(page);
  const likely = await openLikely(page);
  await expect(likely.getByText('1 of 8')).toBeVisible();
  await expectAccessible(page, '#likely');

  await likely.getByRole('button', { name: 'Sayo' }).click();
  await expect(likely.getByText('Sayo (your vote)')).toBeVisible();
  await expect(likely.getByText('67%')).toBeVisible();
  await expect(likely.getByText('33%')).toBeVisible();
  await expect(likely.getByRole('heading', { level: 3 })).toBeFocused();
  await expectAccessible(page, '#likely');
  await likely.getByRole('button', { name: 'Next question' }).click();
  await expect(likely.getByText('2 of 8')).toBeVisible();

  // It goes on where the guest stopped.
  await page.reload();
  await openLikely(page);
  for (let question = 2; question <= 8; question++) {
    await expect(likely.getByText(`${question} of 8`)).toBeVisible();
    await likely.getByRole('button', { name: 'Kayode' }).click();
    await likely.getByRole('button', { name: /Next question|See all the votes/ }).click();
  }
  await expect(likely.getByRole('listitem')).toHaveCount(8);
  await expect(likely.getByText('(your vote)')).toHaveCount(8);
  await expectAccessible(page, '#likely');
  expect(new Set(sent.map(({ id }) => id)).size).toBe(8);
  expect(new Set(sent.map(({ device }) => device)).size).toBe(1);

  await likely.getByRole('button', { name: 'Someone else’s turn' }).click();
  await expect(likely.getByText('1 of 8')).toBeVisible();
  await likely.getByRole('button', { name: 'Kayode' }).click();
  await expect(likely.getByText('Kayode (your vote)')).toBeVisible();
  expect(sent).toHaveLength(9);
  expect(sent[8]?.id).toBe(sent[0]?.id);
  expect(sent[8]?.device).not.toBe(sent[0]?.device);
});

test('a vote that fails says why, and can be sent again', async ({ page }) => {
  const { sent, server } = await setUp(page, { refuse: true });
  const likely = await openLikely(page);
  await likely.getByRole('button', { name: 'Sayo' }).click();
  await expect(likely.getByRole('alert')).toContainText('Wait a minute');
  await expectAccessible(page, '#likely');
  server.refuse = false;
  await likely.getByRole('button', { name: 'Sayo' }).click();
  await expect(likely.getByText('Sayo (your vote)')).toBeVisible();
  expect(sent).toHaveLength(1);
});

test('guesses are locked, secret until the reveal, and one for each person', async ({ page }) => {
  const { sent, server } = await setUp(page);
  const predictions = await openPredictions(page);
  const cards = predictions.getByRole('listitem');
  await expect(cards).toHaveCount(3);
  await expectAccessible(page, '#predictions');

  const guess = async (choice: number) => {
    for (const card of await cards.all()) {
      await card.getByRole('button').nth(choice).click();
      await expect(card.getByText('Your guess', { exact: true })).toBeVisible();
    }
  };
  await guess(0);
  await expect(predictions.getByText('%')).toHaveCount(0);
  await cards.first().getByRole('button').nth(1).click({ force: true });
  await expect(cards.first().getByRole('button').first()).toHaveAttribute('aria-pressed', 'true');
  expect(sent).toHaveLength(3);
  await expectAccessible(page, '#predictions');

  await page.reload();
  await openPredictions(page);
  await expect(predictions.getByText('Your guess', { exact: true })).toHaveCount(3);
  await predictions.getByRole('button', { name: 'Someone else’s turn' }).click();
  await expect(predictions.getByText('Your guess', { exact: true })).toHaveCount(0);
  await guess(1);
  expect(new Set(sent.map(({ device }) => device)).size).toBe(2);

  const ids = [...new Set(sent.map(({ id }) => id))];
  server.revealed = Object.fromEntries(ids.map((id) => [id, { answerIndex: 1, votes: [1, 3, 0] }]));
  await page.reload();
  await openPredictions(page);
  await expect(predictions.getByText('The answers are out!')).toBeVisible();
  await expect(predictions.getByText('The answer', { exact: true })).toHaveCount(3);
  await expect(cards.first().getByText('75%')).toBeVisible();
  await expect(predictions.getByText('Right guesses on this phone: 1 of 2.')).toHaveCount(3);
  await expect(predictions.getByRole('button')).toHaveCount(0);
  await expectAccessible(page, '#predictions');
});
