import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const section = (page: Page) => page.locator('#home-screen');
const steps = (page: Page) => section(page).getByRole('listitem');

async function openSteps(page: Page) {
  await page.goto('/');
  await section(page).getByText('Show me how').click();
}

test.describe('on an iPhone', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  });
  test('the steps are the ones for an iPhone', async ({ page }) => {
    await openSteps(page);
    await expect(steps(page)).toHaveCount(3);
    await expect(steps(page).nth(1)).toContainText('Add to Home Screen');
  });
});

test('Android gets its own steps, and a computer gets both', async ({ page, isMobile }) => {
  await openSteps(page);
  await expect(steps(page)).toHaveCount(isMobile ? 3 : 6);
  await expect(steps(page).first()).toContainText(isMobile ? 'Menu' : 'Share');
  const { violations } = await new AxeBuilder({ page }).include('#home-screen').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});

test('one tap adds it where the browser can, and a no brings back the steps', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const offer = (outcome: string) =>
    page.evaluate((answer) => {
      const event = new Event('beforeinstallprompt', { cancelable: true });
      dispatchEvent(Object.assign(event, { prompt: async () => ({ outcome: answer }) }));
    }, outcome);
  const add = section(page).getByRole('button', { name: 'Add to home screen' });

  await offer('dismissed');
  await add.click();
  await expect(section(page).getByText('Show me how')).toBeVisible();
  await offer('accepted');
  await add.click();
  await expect(section(page).getByRole('status')).toContainText('Added!');
});
