import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the hero says who, when and where', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('#top');
  await expect(hero.getByText('Saturday, 26 June 2027')).toBeVisible();
  await expect(hero.getByText('Akure, Ondo State')).toBeVisible();
  const photo = hero.getByRole('img', { name: /Oluwasayofunmi and Oluwakayode in matching green/ });
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('the front page has no accessibility problems', async ({ page }) => {
  await page.goto('/');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
});

test('nothing moves for guests who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#top')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
    ),
  ).toBe(0);
});
