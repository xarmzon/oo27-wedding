import { expect, type Page, test } from '@playwright/test';

const id = '01MAFFJ2EHNTKA0Z09JZ8D7SPV';

/** Turnstile stops automated browsers, so this stands in for it. */
async function setUp(page: Page, answer: { status?: number; json: object }) {
  const sent: Record<string, unknown>[] = [];
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render: (_, options) => { setTimeout(() => options.callback('token')); return 'widget'; },
        remove: () => {},
      };`,
    }),
  );
  await page.route('/api/signups', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill(answer);
  });
  await page.goto('/');
  const card = page.locator('#rsvp');
  await card.scrollIntoViewIfNeeded();
  // The form's code loads as the guest comes near it.
  await expect(async () => {
    await card.getByRole('button', { name: 'More' }).click();
    await expect(card.getByText('Me + 1')).toBeVisible({ timeout: 300 });
  }).toPass();
  return { card, sent };
}

test('a guest signs up, and can change the answer later', async ({ page }) => {
  const { card, sent } = await setUp(page, { json: { id, going: '10–24' } });
  await card.getByRole('textbox', { name: 'Your name' }).fill('Tolu Adeyemi');
  await card.getByText('Lagos', { exact: true }).click();
  await card.getByRole('textbox', { name: 'WhatsApp number' }).fill('0803 123 4567');
  await card.getByRole('button', { name: 'Count me in' }).click();

  const thanks = card.getByRole('heading', { name: 'See you in Akure, Tolu!' });
  await expect(thanks).toBeFocused();
  await expect(card.getByText('We’ve saved 2 spots.')).toBeVisible();
  await expect(card.getByRole('link', { name: 'Add to my calendar' })).toBeVisible();
  expect(sent[0]).toMatchObject({ name: 'Tolu Adeyemi', partySize: 2, turnstile: 'token' });
  expect(sent[0]).not.toHaveProperty('id');

  await page.reload();
  await card.scrollIntoViewIfNeeded();
  await expect(thanks).toBeVisible();
  await card.getByRole('button', { name: 'Change my answer' }).click();
  await expect(card.getByRole('textbox', { name: 'Your name' })).toHaveValue('Tolu Adeyemi');
  await card.getByRole('switch', { name: /WhatsApp updates/ }).click();
  await expect(card.getByRole('textbox', { name: 'WhatsApp number' })).toBeHidden();
  await card.getByRole('button', { name: 'Save my answer' }).click();
  await expect(thanks).toBeVisible();
  expect(sent[1]).toMatchObject({ id, whatsappOptIn: false });
});

test('several people can sign up on one phone', async ({ page }) => {
  const { card, sent } = await setUp(page, { json: { id, going: '10–24' } });
  const signUp = async (name: string) => {
    await card.getByRole('textbox', { name: 'Your name' }).fill(name);
    await card.getByText('Akure', { exact: true }).click();
    await card.getByRole('textbox', { name: 'WhatsApp number' }).fill('0803 123 4567');
    await card.getByRole('button', { name: 'Count me in' }).click();
  };
  await signUp('Tolu Adeyemi');
  await card.getByRole('button', { name: 'Sign up someone else' }).click();
  await expect(card.getByRole('textbox', { name: 'Your name' })).toHaveValue('');
  await card.getByRole('button', { name: 'Go back' }).click();
  await expect(card.getByRole('heading', { name: 'See you in Akure, Tolu!' })).toBeVisible();

  const another = id.replace(/V$/, 'W');
  await page.route('/api/signups', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { id: another, going: '10–24' } });
  });
  await card.getByRole('button', { name: 'Sign up someone else' }).click();
  await signUp('Mama Tolu');
  await expect(card.getByRole('heading', { name: 'See you in Akure, Mama!' })).toBeFocused();
  expect(sent[1]).not.toHaveProperty('id');

  await page.reload();
  await expect(card.getByRole('listitem')).toHaveText([/Mama Tolu/, /Tolu Adeyemi/]);
  await card.getByRole('button', { name: 'Change the answer of Tolu Adeyemi' }).click();
  await expect(card.getByRole('textbox', { name: 'Your name' })).toHaveValue('Tolu Adeyemi');
});

test('a guest who comes back never sees the empty form', async ({ page }) => {
  await page.addInitScript(
    (guests) => localStorage.setItem('oo27-guests', guests),
    JSON.stringify([
      {
        id,
        form: { name: 'Tolu', phone: '', partySize: 1, fromCity: 'Lagos', whatsappOptIn: false },
      },
    ]),
  );
  // Holds back the page's code, as a slow connection would.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/assets\/.+\.js$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const button = page.locator('#rsvp button[type=submit]');
  await expect(button).toBeAttached();
  await expect(button).toBeHidden();
  release();
  await expect(page.getByRole('heading', { name: 'See you in Akure, Tolu!' })).toBeVisible();
});

test('it says what is missing, and goes to the first problem', async ({ page }) => {
  const { card, sent } = await setUp(page, { json: { id, going: '10–24' } });
  await card.getByRole('button', { name: 'Count me in' }).click();
  await expect(card.getByText('Enter your name')).toBeVisible();
  await expect(card.getByText('Choose where you’re coming from')).toBeVisible();
  await expect(card.getByText('Enter your number, or switch updates off')).toBeVisible();
  await expect(card.getByRole('textbox', { name: 'Your name' })).toBeFocused();
  expect(sent).toEqual([]);
});

test('a refusal keeps what the guest typed', async ({ page }) => {
  const { card } = await setUp(page, { status: 429, json: { error: 'tooMany' } });
  await card.getByRole('textbox', { name: 'Your name' }).fill('Tolu');
  await card.getByText('Akure', { exact: true }).click();
  await card.getByRole('switch', { name: /WhatsApp updates/ }).click();
  await card.getByRole('button', { name: 'Count me in' }).click();
  await expect(card.getByRole('alert')).toHaveText(
    'That was quick! Wait a minute, then try again.',
  );
  await expect(card.getByRole('textbox', { name: 'Your name' })).toHaveValue('Tolu');
});

test('the form is on the page before its code, which waits until it is needed', async ({
  page,
  request,
}) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('Count me in');
  // A tap this early must not make the browser send the form itself.
  expect(html).toMatch(/<div inert="[^>]*>\s*<form/);
  const loaded: string[] = [];
  page.on('request', (sent) => loaded.push(sent.url()));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(loaded.filter((url) => /join-fields|challenges\.cloudflare/.test(url))).toEqual([]);
});
