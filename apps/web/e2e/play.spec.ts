import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

type Row = { id: string; nickname: string; value: number };
const id = (n: number) => `01MAFFJ2EHNTKA0Z09JZ8D7SP${n}`;

/** Turnstile stops automated browsers, so this stands in for it. The board is kept here too. */
async function setUp(page: Page, { refuse = false } = {}) {
  const sent: Record<string, unknown>[] = [];
  const boards: Record<string, Row[]> = {
    quiz: [{ id: id(1), nickname: 'Aunty Bisi', value: 4 }],
    puzzle: [],
    memory: [],
  };
  const answers = { refuse };
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render: (_, options) => { setTimeout(() => options.callback('token')); return 'widget'; },
        remove: () => {},
      };`,
    }),
  );
  await page.route('/api/scores*', (route) => {
    const request = route.request();
    if (request.method() === 'GET') {
      const game = new URL(request.url()).searchParams.get('game') ?? '';
      return route.fulfill({ json: { scores: boards[game] } });
    }
    const score = request.postDataJSON();
    sent.push(score);
    if (answers.refuse) return route.fulfill({ status: 429, json: { error: 'tooMany' } });
    const row = { id: id(sent.length + 1), nickname: score.nickname, value: score.value };
    boards[score.game]?.push(row);
    return route.fulfill({ json: { id: row.id, place: boards[score.game]?.length } });
  });
  await page.goto('/');
  const play = page.locator('#play');
  await play.scrollIntoViewIfNeeded();
  // The games load as the guest comes near them.
  await expect(play.getByRole('heading', { name: 'Leaderboard' })).toBeVisible({ timeout: 20_000 });
  const card = (name: string) => play.getByRole('region', { name });
  return {
    sent,
    answers,
    quiz: card('How well do you know us?'),
    puzzle: card('Put us back together'),
    memory: card('Find the pairs'),
    board: card('Leaderboard'),
    dialog: page.getByRole('dialog'),
  };
}
type Section = Awaited<ReturnType<typeof setUp>>['quiz'];

async function finishQuiz(quiz: Section) {
  for (let question = 1; question <= 5; question++) {
    await expect(quiz.getByText(`Question ${question} of 5`)).toBeVisible();
    await quiz.getByRole('list').getByRole('button').first().click();
    await quiz.getByRole('button', { name: /Next question|See my score/ }).click();
  }
}

/** Puts one piece in its place with every swap. */
async function solvePuzzle(puzzle: Section) {
  const pieces = puzzle.getByRole('list').getByRole('button');
  for (let place = 1; place <= 9; place++) {
    const labels = await pieces.evaluateAll((all) => all.map((one) => one.ariaLabel ?? ''));
    const from = labels.findIndex((label) => label.endsWith(`: piece ${place}`));
    if (from === place - 1) continue;
    await pieces.nth(from).click();
    await expect(pieces.nth(from)).toHaveAttribute('aria-pressed', 'true');
    await pieces.nth(place - 1).click();
  }
}

async function findPairs(memory: Section, wait: () => Promise<void>) {
  const cards = memory.getByRole('list').getByRole('button');
  const names: string[] = [];
  const flip = async (card: number) => {
    await cards.nth(card).click();
    await expect(cards.nth(card)).toHaveAttribute('aria-label', /: /);
    names[card] = ((await cards.nth(card).getAttribute('aria-label')) ?? '').replace(
      /^Card \d+: |, found$/g,
      '',
    );
  };
  for (let card = 0; card < 12; card += 2) {
    await flip(card);
    await flip(card + 1);
    await wait();
  }
  for (const name of new Set(names)) {
    const [first = 0, second = 0] = names.flatMap((one, card) => (one === name ? card : []));
    const label = (await cards.nth(first).getAttribute('aria-label')) ?? '';
    if (label.endsWith('found')) continue;
    await cards.nth(first).click();
    await cards.nth(second).click();
  }
}

test('several people play on one phone, each with their own score', async ({ page }) => {
  const { sent, quiz, board, dialog } = await setUp(page);
  await expect(board.getByRole('listitem')).toHaveText([/Aunty Bisi.*4 right/]);
  await finishQuiz(quiz);
  await expect(quiz.getByRole('paragraph').filter({ hasText: /^\d\/5/ })).toBeFocused();

  await expect(dialog.getByRole('heading', { name: /^You got \d of 5 right!$/ })).toBeVisible();
  await dialog.getByRole('button', { name: 'Add me to the leaderboard' }).click();
  await expect(dialog.getByText('Enter a nickname')).toBeVisible();
  await dialog.getByRole('textbox', { name: 'Nickname' }).fill(' Tolu ');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(quiz.getByText('Tolu is number 2 on the leaderboard.')).toBeFocused();
  await expect(board.getByRole('listitem').nth(1)).toContainText('ToluPlayed here');

  await quiz.getByRole('button', { name: 'Play again' }).click();
  await finishQuiz(quiz);
  const who = quiz.getByRole('group', { name: 'Who played?' });
  await expect(who.getByRole('button')).toHaveText(['Tolu', 'Someone else']);
  // Nothing is sent until someone says who it was.
  await page.waitForTimeout(1500);
  expect(sent).toHaveLength(1);
  await who.getByRole('button', { name: 'Someone else' }).click();
  await dialog.getByRole('textbox', { name: 'Nickname' }).fill('Mum');
  await dialog.getByRole('button', { name: 'Add me to the leaderboard' }).click();
  await expect(quiz.getByText('Mum is number 3 on the leaderboard.')).toBeVisible();

  await page.reload();
  await page.locator('#play').scrollIntoViewIfNeeded();
  await finishQuiz(quiz);
  await expect(who.getByRole('button')).toHaveText(['Mum', 'Tolu', 'Someone else']);
  await who.getByRole('button', { name: 'Tolu' }).click();
  await expect(quiz.getByText('Tolu is number 4 on the leaderboard.')).toBeVisible();
  expect(sent.map(({ nickname }) => nickname)).toEqual(['Tolu', 'Mum', 'Tolu']);
  expect(new Set(sent.map(({ device }) => device)).size).toBe(1);
});

test('a guest rebuilds the photo with the keyboard, and can say no to the leaderboard', async ({
  page,
}) => {
  const { sent, puzzle, board, dialog } = await setUp(page);
  const pieces = puzzle.getByRole('list').getByRole('button');
  await pieces.first().focus();
  await page.keyboard.press('Enter');
  await expect(pieces.first()).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(pieces.first()).toHaveAttribute('aria-pressed', 'false');
  await expect(puzzle.getByText('Moves: 0')).toBeVisible();

  await solvePuzzle(puzzle);
  await expect(puzzle.getByText('Beautiful! You rebuilt us in 8 moves.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Not now' }).click();
  await expect(dialog).toBeHidden();
  expect(sent).toEqual([]);

  await puzzle.getByRole('button', { name: 'Add my score to the leaderboard' }).click();
  await dialog.getByRole('textbox', { name: 'Nickname' }).fill('Dami');
  await dialog.getByRole('button', { name: 'Add me to the leaderboard' }).click();
  await expect(puzzle.getByText('Dami is number 1 on the leaderboard.')).toBeVisible();
  await expect(board.getByRole('tab', { name: 'Puzzle' })).toHaveAttribute('aria-selected', 'true');
  await expect(board.getByRole('listitem')).toHaveText([/Dami.*Played here.*8 moves/]);
  await puzzle.getByRole('button', { name: 'Play again' }).click();
  await expect(puzzle.getByText('Moves: 0')).toBeVisible();
});

test('the memory game keeps the time, and says why a score wasn’t saved', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('oo27-players', JSON.stringify([{ id: 'Femi' }])),
  );
  const { sent, answers, memory } = await setUp(page, { refuse: true });
  await expect(memory.getByText('Time: 0:00')).toBeVisible();
  // Long enough for the two cards to close again, and for a time the leaderboard believes.
  await findPairs(memory, () => page.waitForTimeout(1800));
  await expect(memory.getByText(/^All pairs found in 0:\d\d and \d+ moves!$/)).toBeVisible();
  const femi = memory.getByRole('button', { name: 'Femi' });
  await femi.click();
  await expect(memory.getByRole('alert')).toHaveText(
    'That was quick! Wait a minute, then try again.',
  );
  answers.refuse = false;
  await femi.click();
  await expect(memory.getByText('Femi is number 1 on the leaderboard.')).toBeVisible();
  expect(sent).toHaveLength(2);
  expect(sent[1]).toMatchObject({ game: 'memory', nickname: 'Femi' });
  expect(sent[1]?.value).toBeGreaterThanOrEqual(10);
});

test('the leaderboard says when it is empty or can’t load', async ({ page }) => {
  const { board } = await setUp(page);
  await board.getByRole('tab', { name: 'Memory' }).click();
  await expect(board.getByText('Nobody is here yet.')).toBeVisible();
  await page.route('/api/scores*', (route) => route.abort());
  await page.reload();
  await page.locator('#play').scrollIntoViewIfNeeded();
  await expect(board.getByText('We couldn’t reach the site.')).toBeVisible({ timeout: 20_000 });
  await expect(board.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('the games fit a small phone, and everyone can use them', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const { quiz } = await setUp(page);
  await quiz.getByRole('list').getByRole('button').first().click();
  await expect(quiz.getByRole('button', { name: 'Next question' })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page }).include('#play').analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
});

test('the leaderboard is under the quiz on a wide screen, and last on a phone', async ({
  page,
  isMobile,
}) => {
  const { quiz, memory, board } = await setUp(page);
  const above = await (isMobile ? memory : quiz).boundingBox();
  const box = await board.boundingBox();
  if (!above || !box) throw new Error('Not on the page');
  expect(box.x).toBe(above.x);
  expect(Math.round(box.y - above.y - above.height)).toBe(16);
});
