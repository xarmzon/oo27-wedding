import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('before any code runs', () => {
  test.use({ javaScriptEnabled: false });
  test('a question opens and closes', async ({ page }) => {
    await page.goto('/');
    const faq = page.locator('#faq');
    const answer = faq.getByText('Our colours are plum, onion pink and champagne gold.');
    await expect(answer).toBeHidden();
    await faq.getByText('What should I wear?').click();
    await expect(answer).toBeVisible();
    await faq.getByText('What should I wear?').click();
    await expect(answer).toBeHidden();
  });
});

test('the questions work with the keyboard and a screen reader', async ({ page }) => {
  await page.goto('/#faq');
  const faq = page.locator('#faq');
  await expect(faq.getByRole('heading', { level: 3 })).toHaveCount(9);
  await faq.locator('summary').first().focus();
  await page.keyboard.press('Enter');
  await expect(faq.getByText('This is our save the date.')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include('#faq').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});

test('search engines get the answers that are final', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('script[type="application/ld+json"]').textContent();
  const questions = JSON.parse(text ?? '')['@graph'].find(
    (item: { '@type': string }) => item['@type'] === 'FAQPage',
  );
  expect(questions.mainEntity.map(({ name }: { name: string }) => name)).toEqual([
    'What should I wear?',
    'Where should I stay?',
    'Can I send a gift?',
  ]);
});
