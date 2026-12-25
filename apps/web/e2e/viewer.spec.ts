import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const titles = ['The night class', 'The phone number', 'Study days'];
const live = {
  now: '2027-03-26T08:00:00.000Z',
  going: null,
  memories: titles.map((title, index) => ({
    n: index + 2,
    title,
    text: `About ${title.toLowerCase()}.`,
    imageKey: `content/memory/${index}.jpg`,
    imageAlt: `Photo of ${title.toLowerCase()}`,
  })),
  liveStream: { isOpen: false, url: null },
  uploadsOpen: false,
  invitationReleased: false,
  asoEbi: { isOpen: true, soldOut: [] },
};

const viewer = (page: Page, name: string) => page.getByRole('dialog', { name });
const opener = (page: Page) => page.getByRole('button', { name: 'See the photo of The phone' });

async function openSecond(page: Page) {
  await page.route('/api/live', (route) => route.fulfill({ json: live }));
  await page.route('/media/content/memory/**', (route) =>
    route.fulfill({ path: 'public/share.jpg' }),
  );
  await page.goto('/');
  await opener(page).scrollIntoViewIfNeeded();
  await opener(page).click();
  await expect(viewer(page, 'The phone number').getByText('2 of 3')).toBeVisible();
  await expect(
    viewer(page, 'The phone number').getByAltText('Photo of the phone number'),
  ).toBeInViewport({ ratio: 0.99 });
  await page.waitForTimeout(250);
}

test('the main photo opens full screen', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page
    .locator('#top')
    .getByRole('button', { name: /in matching green/ })
    .click();
  const dialog = viewer(page, 'Sayo & Kayode');
  const photo = dialog.getByRole('img');
  await expect(photo).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByRole('button', { name: 'Next photo' })).toHaveCount(0);
  const { width = 0, height = 0 } = (await photo.boundingBox()) ?? {};
  expect(width / height).toBeCloseTo(1170 / 1462, 1);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
});

test('a guest goes through the photos of a section, and comes back to the same place', async ({
  page,
}) => {
  await openSecond(page);
  const before = await page.evaluate(() => window.scrollY);
  const next = page.getByRole('button', { name: 'Next photo' });
  await next.click();
  await expect(viewer(page, 'Study days').getByAltText('Photo of study days')).toBeInViewport({
    ratio: 0.9,
  });
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(viewer(page, 'The phone number')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(viewer(page, 'The night class').getByText('1 of 3')).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(opener(page)).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('a tap beside the photo closes it, and a tap on it doesn’t', async ({ page }) => {
  await openSecond(page);
  const photo = viewer(page, 'The phone number').getByAltText('Photo of the phone number');
  await photo.click();
  await page.waitForTimeout(250);
  await expect(photo).toBeVisible();
  const box = await photo.boundingBox();
  await page.mouse.click((box?.x ?? 0) + 40, (box?.y ?? 0) - 20);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a phone closes it by pulling the photo down', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Needs a finger.');
  await openSecond(page);
  const box = await viewer(page, 'The phone number')
    .getByAltText('Photo of the phone number')
    .boundingBox();
  const x = (box?.x ?? 0) + 100;
  const y = (box?.y ?? 0) + 20;
  const finger = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', down: number) =>
    finger.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + down }],
    });
  const pull = async (distance: number) => {
    await touch('touchStart', 0);
    for (let step = 1; step <= 6; step++) await touch('touchMove', (distance * step) / 6);
    await touch('touchEnd', 0);
  };
  await pull(50);
  await page.waitForTimeout(250);
  await expect(page.getByRole('dialog')).toBeVisible();
  await pull(200);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
