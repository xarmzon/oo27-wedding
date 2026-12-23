import { expect, type Page, test } from '@playwright/test';

// Desktop and phone share the settings and run at the same time, so each changes its own, and
// puts back what it changed.

async function edit(page: Page, title: string) {
  await page.getByRole('button', { name: `Edit ${title}`, exact: true }).click();
  return page.getByRole('dialog', { name: title });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/settings');
  await expect(page.getByRole('button', { name: 'Edit Wedding' })).toBeVisible({
    timeout: 20_000,
  });
});

test('a setting can be changed', async ({ page, isMobile }) => {
  const [title, label] = isMobile
    ? ['Secret message', 'Message']
    : ['Sharing and search', 'Page title'];
  const save = async (value: string) => {
    const form = await edit(page, title);
    await form.getByLabel(label).fill(value);
    await form.getByRole('button', { name: 'Save' }).click();
    await expect(form).toBeHidden();
  };
  const form = await edit(page, title);
  const before = await form.getByLabel(label).inputValue();
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toBeHidden();

  await save(`Test ${title}`);
  await expect(page.locator('main dd').getByText(`Test ${title}`)).toBeVisible();
  await save(before);
  await expect(page.locator('main dd').getByText(`Test ${title}`)).toHaveCount(0);
});

test('the payment message shows what a guest would get', async ({ page }) => {
  const form = await edit(page, 'Aso-ebi');
  await form.getByLabel('Payment message').fill('Hi {name}, {balance} is left. {bnak}');
  await expect(form.getByRole('region', { name: 'What Ada would get' })).toContainText(
    'Hi Ada, ₦60,000 is left.',
  );
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form.getByText('We can’t fill in {bnak}')).toBeVisible();
});

test('a venue can’t be shown before it has a name', async ({ page }) => {
  const form = await edit(page, 'Wedding');
  await form.getByLabel('Venue', { exact: true }).fill('');
  await form.getByRole('switch', { name: 'Show the venue on the site' }).click();
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form.getByText('Enter the venue, or stop showing it')).toBeVisible();
});

test('the link picture is cut to the shape WhatsApp uses', async ({ page }) => {
  const form = await edit(page, 'Sharing and search');
  const picture = form.getByRole('region', { name: 'How it looks in WhatsApp' }).locator('img');
  const before = (await picture.count()) ? await picture.getAttribute('src') : '';
  await form.locator('input[type=file]').setInputFiles('../../design/assets/couple-green.jpg');
  await expect(picture).not.toHaveAttribute('src', before ?? '', { timeout: 20_000 });
  await expect
    .poll(() =>
      picture.evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight]),
    )
    .toEqual([1200, 630]);
});
