import { expect, type Page, test } from '@playwright/test';

const photo = '../../design/assets/couple-green.jpg';

// Desktop and phone share the content and run at the same time, so each uses its own photo, and
// removes it afterwards. The phone's is a memory that is still locked, which guests can't see yet.
const slotFor = (isMobile: boolean) => (isMobile ? 'Study days' : 'Friends first');

const slot = (page: Page, name: string) => page.locator('main').getByRole('button', { name });

async function open(page: Page, name: string) {
  await page.goto('/admin/content/photos');
  await expect(slot(page, name)).toBeVisible({ timeout: 20_000 });
  await slot(page, name).click();
  return page.getByRole('dialog', { name });
}

test('a photo can be added, seen in its section, and removed', async ({ page, isMobile }) => {
  const name = slotFor(isMobile);
  const add = await open(page, name);
  await add.getByLabel('Add photo').setInputFiles(photo);
  await expect(add.getByRole('button', { name: 'Remove photo' })).toBeVisible({ timeout: 20_000 });
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add.getByText('Say what the photo shows')).toBeVisible();
  await add.getByLabel('Describe the photo').fill('Sayo and Kayode in green');
  await add.getByRole('button', { name: 'Save' }).click();
  await expect(add).toBeHidden();
  await expect(slot(page, `${name} Added`)).toBeVisible();

  await page.goto(`/admin/content/${isMobile ? 'memories' : 'story'}`);
  const image = page.locator('main li').filter({ hasText: name }).getByRole('img');
  await expect(image).toHaveAccessibleName('Sayo and Kayode in green', { timeout: 20_000 });
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);

  const remove = await open(page, name);
  await remove.getByRole('button', { name: 'Remove photo' }).click();
  await remove.getByRole('button', { name: 'Save' }).click();
  await expect(remove).toBeHidden();
  await expect(slot(page, `${name} Added`)).toBeHidden();
});

test('a file that is not a photo is refused with a reason', async ({ page, isMobile }) => {
  const form = await open(page, slotFor(isMobile));
  await form.getByLabel('Add photo').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not a photo'),
  });
  await expect(form.getByRole('alert')).toBeVisible();
  await expect(form.getByText('Choose a photo', { exact: true })).toBeVisible();
});
