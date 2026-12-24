import { expect, test } from '@playwright/test';

test('a mouse can go through the moments with the arrows', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones swipe.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const moments = page.locator('#moments');
  const back = moments.getByRole('button', { name: 'Earlier moments' });
  const more = moments.getByRole('button', { name: 'More moments' });
  const hiddenPart = () =>
    moments
      .getByRole('listitem')
      .last()
      .evaluate((item) => Math.round(item.getBoundingClientRect().right - window.innerWidth));
  await expect(back).toHaveAttribute('aria-disabled', 'true');
  expect(await hiddenPart()).toBeGreaterThan(0);

  await expect(async () => {
    await more.click();
    await expect(more).toHaveAttribute('aria-disabled', 'true', { timeout: 500 });
  }).toPass();
  expect(await hiddenPart()).toBeLessThanOrEqual(0);
  await expect(more).toBeFocused();

  await expect(async () => {
    await back.click();
    await expect(back).toHaveAttribute('aria-disabled', 'true', { timeout: 500 });
  }).toPass();
});

test('phones see that they can swipe, and part of the next moment', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Computers have arrows.');
  await page.goto('/');
  const moments = page.locator('#moments');
  await expect(moments.getByText('Swipe through')).toBeVisible();
  await expect(moments.getByRole('button')).toHaveCount(0);
  const second = moments.getByRole('listitem').nth(1);
  await second.scrollIntoViewIfNeeded();
  await expect(second).toBeInViewport();
});

test('the arrow keys move the moments', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Needs a keyboard.');
  await page.goto('/');
  const strip = page.locator('#moments').getByRole('list');
  await strip.focus();
  await expect(async () => {
    await page.keyboard.press('ArrowRight');
    expect(await strip.evaluate((list) => list.scrollLeft)).toBeGreaterThan(100);
  }).toPass();
});
