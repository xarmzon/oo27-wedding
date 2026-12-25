import { expect, type Page, test } from '@playwright/test';

const id = '01MAFFJ2EHNTKA0Z09JZ8D7SPV';
const live = {
  now: '2027-01-10T00:00:00Z',
  going: null,
  memories: [],
  liveStream: { isOpen: false, url: null },
  uploadsOpen: false,
  invitationReleased: false,
};

type Options = { isOpen?: boolean; soldOut?: (ids: string[]) => string[]; answer?: object };

async function setUp(page: Page, { isOpen = true, soldOut, answer }: Options = {}) {
  const sent: Record<string, unknown>[] = [];
  let count = 0;
  // Turnstile stops automated browsers, so this stands in for it.
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render: (_, options) => { setTimeout(() => options.callback('token')); return 'widget'; },
        remove: () => {},
      };`,
    }),
  );
  await page.route('/api/aso-orders', (route) => {
    const order = route.request().postDataJSON();
    sent.push(order);
    count += 1;
    return route.fulfill(
      answer ?? {
        json: { id: order.id ?? id.replace(/V$/, String(count)), totalKobo: 4_500_000 * order.qty },
      },
    );
  });
  const html = await (await page.request.get('/')).text();
  const section = html.slice(html.indexOf('id="aso-ebi"'));
  const ids = [...new Set(section.match(/value="(01[0-9A-Z]{24})"/g) ?? [])].map((value) =>
    value.slice(7, -1),
  );
  await page.route('/api/live', (route) =>
    route.fulfill({ json: { ...live, asoEbi: { isOpen, soldOut: soldOut?.(ids) ?? [] } } }),
  );
  await page.goto('/');
  const card = page.locator('#aso-ebi');
  await card.scrollIntoViewIfNeeded();
  return { card, sent, ids };
}

const fillIn = async (card: ReturnType<Page['locator']>, name: string) => {
  await expect(card.locator('[inert]')).toHaveCount(0);
  await card.getByRole('textbox', { name: 'Your name' }).fill(name);
  await card.getByRole('textbox', { name: 'WhatsApp number' }).fill('0803 123 4567');
};

test('a guest reserves, changes the order, and orders something else', async ({ page }) => {
  const { card, sent } = await setUp(page);
  await fillIn(card, 'Tolu Adeyemi');
  await expect(card.getByRole('radio', { name: /Ladies/ })).toBeChecked();
  await card.getByRole('button', { name: 'More' }).click();
  await expect(card.getByText('₦90,000')).toBeVisible();
  await card.getByRole('button', { name: 'Reserve my aso-ebi' }).click();

  await expect(card.getByRole('heading', { name: 'Reserved, Tolu!' })).toBeFocused();
  await expect(card.getByText('2 × Ladies: lace + gele, ₦90,000.')).toBeVisible();
  expect(sent[0]).toMatchObject({ qty: 2, name: 'Tolu Adeyemi', turnstile: 'token' });
  expect(sent[0]).not.toHaveProperty('id');

  await page.reload();
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('button', { name: 'Change order' }).click();
  await expect(card.getByRole('textbox', { name: 'Your name' })).toHaveValue('Tolu Adeyemi');
  await card.getByRole('button', { name: 'Fewer' }).click();
  await card.getByRole('button', { name: 'Save my order' }).click();
  await expect(card.getByText('1 × Ladies: lace + gele, ₦45,000.')).toBeVisible();
  expect(sent[1]).toMatchObject({ id: id.replace(/V$/, '1'), qty: 1 });

  await card.getByRole('button', { name: 'Order something else' }).click();
  await card.getByText('Men: fabric + fila').click();
  await fillIn(card, 'Tolu Adeyemi');
  await expect(card.getByText('Total₦35,000')).toBeVisible();
  await card.getByRole('button', { name: 'Reserve my aso-ebi' }).click();
  await expect(card.getByRole('listitem')).toHaveText([/Men: fabric/, /Ladies: lace/]);
  expect(sent[2]).not.toHaveProperty('id');
});

test('the name and number come from the sign-up', async ({ page }) => {
  await page.addInitScript(
    (guests) => localStorage.setItem('oo27-guests', guests),
    JSON.stringify([
      {
        id,
        form: {
          name: 'Tolu Adeyemi',
          phone: '0803 123 4567',
          partySize: 1,
          fromCity: 'Lagos',
          whatsappOptIn: true,
        },
      },
    ]),
  );
  const { card, sent } = await setUp(page);
  await expect(card.getByRole('textbox', { name: 'Your name' })).toHaveValue('Tolu Adeyemi');
  await card.getByRole('button', { name: 'Reserve my aso-ebi' }).click();
  await expect(card.getByRole('heading', { name: 'Reserved, Tolu!' })).toBeVisible();
  expect(sent[0]).toMatchObject({ phone: '0803 123 4567' });
});

test('each label belongs to its own form', async ({ page }) => {
  const { card } = await setUp(page);
  await expect(card.locator('[inert]')).toHaveCount(0);
  await card.getByText('Your name').click();
  await expect(card.getByRole('textbox', { name: 'Your name' })).toBeFocused();
  const ids = await page
    .locator('[id]')
    .evaluateAll((elements) => elements.filter((e) => !e.closest('svg')).map(({ id }) => id));
  expect(ids.filter((value, index) => ids.indexOf(value) !== index)).toEqual([]);
});

test('it says what is missing', async ({ page }) => {
  const { card, sent } = await setUp(page);
  await expect(card.locator('[inert]')).toHaveCount(0);
  await card.getByRole('button', { name: 'Reserve my aso-ebi' }).click();
  await expect(card.getByText('Enter your name')).toBeVisible();
  await expect(card.getByText('Enter your number')).toBeVisible();
  await expect(card.getByRole('textbox', { name: 'Your name' })).toBeFocused();
  expect(sent).toEqual([]);
});

test('a refusal keeps what the guest typed', async ({ page }) => {
  const { card } = await setUp(page, {
    answer: {
      status: 409,
      json: { error: 'soldOut', fields: { qty: 'Only 1 left. Try a smaller number.' } },
    },
  });
  await fillIn(card, 'Tolu');
  await card.getByRole('button', { name: 'Reserve my aso-ebi' }).click();
  await expect(card.getByRole('alert')).toHaveText('Only 1 left. Try a smaller number.');
  await expect(card.getByRole('textbox', { name: 'Your name' })).toHaveValue('Tolu');
});

test('a sold-out package can’t be chosen', async ({ page }) => {
  const { card } = await setUp(page, { soldOut: (ids) => ids.slice(0, 1) });
  await expect(card.getByRole('radio', { name: /Ladies.*Sold out/ })).toBeDisabled();
  await expect(card.getByRole('radio', { name: /Men/ })).toBeChecked();
});

test('it says so when everything is taken, or orders are closed', async ({ page }) => {
  const { card } = await setUp(page, { soldOut: (ids) => ids });
  await expect(card.getByText('It’s all taken!')).toBeVisible();
  await expect(card.getByRole('button')).toHaveCount(0);

  await page.unrouteAll();
  const closed = await setUp(page, { isOpen: false });
  await expect(closed.card.getByText('Orders are now closed.')).toBeVisible();
  await expect(closed.card.getByRole('button')).toHaveCount(0);
});
