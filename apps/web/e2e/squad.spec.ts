import { expect, test } from '@playwright/test';

test('everyone in the squad is in the page, with their role and line', async ({ request }) => {
  const html = await (await request.get('/')).text();
  const squad = html.slice(html.indexOf('id="squad"'));
  for (const text of ['Maid of honour', 'Best man', 'Wisdom', 'Flower girl in chief'])
    expect(squad).toContain(text);
});

test('phones swipe through the squad', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Wider screens show everyone.');
  await page.goto('/');
  const squad = page.locator('#squad');
  await expect(squad.getByText('Swipe to meet everyone')).toBeVisible();
  const last = squad.getByRole('listitem').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 0.9 });
});

test('computers see everyone at once, four in a row', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones swipe.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const squad = page.locator('#squad');
  await squad.scrollIntoViewIfNeeded();
  await expect(squad.getByText('Swipe to meet everyone')).toBeHidden();
  await expect(squad.getByRole('list')).not.toHaveAttribute('tabindex');
  const boxes = await squad
    .getByRole('listitem')
    .evaluateAll((people) => people.map((person) => person.getBoundingClientRect().toJSON()));
  expect(boxes).toHaveLength(8);
  expect(new Set(boxes.slice(0, 4).map(({ top }) => Math.round(top))).size).toBe(1);
  expect(boxes[4].top).toBeGreaterThan(boxes[0].bottom);
});
