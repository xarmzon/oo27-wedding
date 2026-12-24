import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const live = {
  now: '2027-01-26T08:00:00.000Z',
  going: null,
  memories: [
    {
      n: 2,
      title: 'The night class',
      text: 'Small GLT.',
      imageKey: 'content/memory/night.jpg',
      imageAlt: 'The two of us in class',
    },
  ],
  liveStream: { isOpen: false, url: null },
  uploadsOpen: false,
  invitationReleased: false,
  asoEbi: { isOpen: true, soldOut: [] },
};
const vault = (page: Page) => page.locator('#memories');

async function openWithNight(page: Page) {
  await page.route('/api/live', (route) => route.fulfill({ json: live }));
  await page.route('/media/content/memory/**', (route) =>
    route.fulfill({ path: 'public/share.jpg' }),
  );
  await page.goto('/');
}

test('locked memories give nothing away', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('Welcome to our story');
  for (const secret of ['The phone number', 'Study days', 'content/memory']) {
    expect(html, secret).not.toContain(secret);
  }
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00+01:00'));
  await page.goto('/');
  await expect(vault(page).getByText('1 of 6 unlocked.')).toBeVisible();
  await expect(vault(page).getByRole('listitem').nth(1)).toContainText(
    'Locked · opens 26 JanMemory #2Unlocks in 33 days. Come back!',
  );
});

test('a memory that opened after the page was built shows, and its photo opens large', async ({
  page,
}) => {
  await openWithNight(page);
  await expect(vault(page).getByText('2 of 6 unlocked.')).toBeVisible();
  const button = vault(page).getByRole('button', { name: 'See the photo of The night class' });
  await button.click();
  const dialog = page.getByRole('dialog', { name: 'The night class' });
  await expect(dialog.getByRole('img', { name: 'The two of us in class' })).toBeInViewport();
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(300);
  const { violations } = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(button).toBeFocused();
});
