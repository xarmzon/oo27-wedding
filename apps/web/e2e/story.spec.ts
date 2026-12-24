import { expect, test } from '@playwright/test';

test('the story reads from top to bottom, and ends with the quote', async ({ page }) => {
  await page.goto('/');
  const story = page.locator('#story');
  await expect(story.getByRole('heading', { level: 3 })).toHaveText([
    'The first hello',
    'Straight A’s',
    'Friends first',
    'The question',
    'The introduction',
    'Forever begins',
  ]);
  await expect(story.getByRole('blockquote')).toHaveText('Two names. One Oluwa. A lifetime of us.');
});

test('it is a timeline on phones and full rows of cards on computers', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const cards = page.locator('#story li, #story figure');
  await expect(cards).toHaveCount(7);
  const boxes = await cards.evaluateAll((elements) =>
    elements.map((element) => {
      const { right, top } = element.getBoundingClientRect();
      return { right: Math.round(right), top: Math.round(top) };
    }),
  );
  const tops = [...new Set(boxes.map(({ top }) => top))].sort((a, b) => a - b);
  const rows = tops.map((top) => boxes.filter((box) => box.top === top));
  expect(rows.map((row) => row.length)).toEqual(isMobile ? [1, 1, 1, 1, 1, 1, 1] : [2, 2, 3]);
  const ends = rows.map((row) => Math.max(...row.map(({ right }) => right)));
  expect(new Set(ends).size).toBe(1);
});
