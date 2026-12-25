import { expect, type Page, test } from '@playwright/test';

const signedUp = (page: Page, ...cities: string[]) =>
  page.addInitScript((from) => {
    const guests = from.map((fromCity, id) => ({
      id: String(id),
      form: { name: 'Tolu', partySize: 1, fromCity, whatsappOptIn: false, phone: '' },
    }));
    localStorage.setItem('oo27-guests', JSON.stringify(guests));
  }, cities);

/** The marks and the tabs come with code that loads as the guest gets near. */
async function openTravel(page: Page) {
  await page.goto('/');
  const travel = page.locator('#travel');
  await travel.scrollIntoViewIfNeeded();
  return travel;
}
const mark = 'For you';

test('every way to travel is in the page, before any code runs', async ({ request }) => {
  const html = await (await request.get('/')).text();
  for (const text of ['From Ilorin', 'Akure Airport (AKR)', 'Short-let apartments', 'Idanre Hills'])
    expect(html).toContain(text);
});

test('a guest looks through the tabs with a mouse, a finger or the keyboard', async ({ page }) => {
  const travel = await openTravel(page);
  const tab = (name: string) => travel.getByRole('tab', { name });
  await expect(tab('By road')).toHaveAttribute('aria-selected', 'true');
  await expect(travel.getByRole('heading', { name: 'From Ibadan' })).toBeVisible();
  await expect(travel.getByText(mark, { exact: true })).toHaveCount(0);

  await expect(async () => {
    await tab('Where to stay').click();
    await expect(travel.getByText('Short-let apartments')).toBeVisible({ timeout: 300 });
  }).toPass();
  await expect(travel.getByRole('heading', { name: 'From Ibadan' })).toBeHidden();

  await page.keyboard.press('ArrowRight');
  await expect(tab('Getting around')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(travel.getByRole('heading', { name: 'Wedding shuttle' })).toBeVisible();

  await expect(travel.getByRole('link', { name: 'Open Akure in Maps' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps/search/?api=1&query=Akure%2C+Ondo+State',
  );
});

test('a guest sees their own route marked', async ({ page }) => {
  await signedUp(page, 'Ilorin');
  const travel = await openTravel(page);
  const marked = travel
    .getByRole('listitem')
    .filter({ has: page.getByText(mark, { exact: true }) });
  await expect(marked).toHaveCount(1);
  await expect(marked.getByRole('heading')).toHaveText('From Ilorin');
});

test('a guest from abroad starts with the flights', async ({ page }) => {
  await signedUp(page, 'Abroad');
  const travel = await openTravel(page);
  await expect(travel.getByRole('tab', { name: 'By air' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(travel.getByText(mark, { exact: true })).toHaveCount(2);
});

test('two guests on one phone both see their route', async ({ page }) => {
  await signedUp(page, 'Lagos', 'Ibadan');
  const travel = await openTravel(page);
  await expect(travel.getByText(mark, { exact: true }).filter({ visible: true })).toHaveCount(2);
});
