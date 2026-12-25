import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import type { Refused } from '../public-write.ts';
import { order } from './order.ts';
import { createTestDb } from './test-db.ts';

const { asoOrders, asoPackages } = schema;

let db: Db;
let close: () => Promise<void>;
let ladies: string;
let men: string;
beforeAll(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  await test.database.batch(buildSeed({ samples: false }).map((sql) => test.database.prepare(sql)));
  const packages = await db.select().from(asoPackages).orderBy(asoPackages.sort);
  [ladies, men] = packages.map(({ id }) => id) as [string, string];
});
afterAll(() => close());
beforeEach(async () => {
  await db.delete(asoOrders);
  await db.update(asoPackages).set({ stockLimit: null, active: true, deletedAt: null });
});

const before = new Date('2027-03-31T22:59:58Z');
const after = new Date('2027-03-31T22:59:59Z');
type Form = Partial<Parameters<typeof order>[2]>;
const send = (form: Form = {}, now = before) =>
  order(
    db,
    [
      { id: ladies, priceKobo: 4_500_000 },
      { id: men, priceKobo: 3_500_000 },
    ],
    { packageId: ladies, qty: 2, name: 'Tolu', phone: '+2348031234567', turnstile: 't', ...form },
    'hash',
    now,
  );
const refusal = (sent: Promise<unknown>) =>
  sent.then(
    () => 'saved',
    ({ reason, fields }: Refused) => fields?.qty ?? reason,
  );
const rows = () => db.select().from(asoOrders);

it('reserves at the price on the site, whatever the admin has changed since', async () => {
  await db.update(asoPackages).set({ priceKobo: 9_900_000 }).where(eq(asoPackages.id, ladies));
  const { id, totalKobo } = await send();
  expect(totalKobo).toBe(9_000_000);
  expect(await rows()).toMatchObject([
    {
      id,
      packageId: ladies,
      qty: 2,
      name: 'Tolu',
      phoneE164: '+2348031234567',
      unitPriceKobo: 4_500_000,
      totalKobo: 9_000_000,
      status: 'reserved',
      ipHash: 'hash',
    },
  ]);
});

it('closes when the deadline passes', async () => {
  expect(await refusal(send({}, after))).toBe('closed');
  expect(await rows()).toEqual([]);
});

it.each([{ active: false }, { deletedAt: 'now' }])(
  'refuses a package we took away: %j',
  async (change) => {
    await db.update(asoPackages).set(change).where(eq(asoPackages.id, ladies));
    expect(await refusal(send())).toBe('gone');
    expect(await refusal(send({ packageId: '01MAFFJ2EHNTKA0Z09JZ8D7SPV' }))).toBe('gone');
  },
);

it('never sells more than there is', async () => {
  await db.update(asoPackages).set({ stockLimit: 5 }).where(eq(asoPackages.id, ladies));
  const results = await Promise.all([1, 2, 3, 4].map(() => refusal(send())));
  expect(results.filter((result) => result === 'saved')).toHaveLength(2);
  expect(await rows()).toHaveLength(2);
  expect(await refusal(send())).toBe('Only 1 left. Try a smaller number.');
  await send({ qty: 1 });
  expect(await refusal(send({ qty: 1 }))).toBe('This one has just sold out.');
  await db.update(asoOrders).set({ status: 'cancelled' });
  expect(await refusal(send({ qty: 5 }))).toBe('saved');
});

it('changes the same order, and leaves its own units out of the count', async () => {
  await db.update(asoPackages).set({ stockLimit: 3 }).where(eq(asoPackages.id, ladies));
  const { id } = await send();
  expect(await send({ id, qty: 3 })).toEqual({ id, totalKobo: 13_500_000 });
  expect(await refusal(send({ id, qty: 4 }))).toBe('Only 3 left. Try a smaller number.');
  expect(await send({ id, packageId: men, qty: 1 })).toEqual({ id, totalKobo: 3_500_000 });
  expect(await rows()).toMatchObject([{ id, packageId: men, qty: 1, unitPriceKobo: 3_500_000 }]);
});

it('keeps the price of an order that only changes its number', async () => {
  const { id } = await send();
  await db.update(asoOrders).set({ unitPriceKobo: 4_000_000 });
  expect((await send({ id, qty: 1 })).totalKobo).toBe(4_000_000);
});

it.each([{ amountPaidKobo: 100 }, { status: 'paid' }, { status: 'ready' }] as const)(
  'leaves an order we already started on: %j',
  async (change) => {
    const { id } = await send();
    await db.update(asoOrders).set(change);
    expect(await refusal(send({ id, qty: 1 }))).toBe('started');
    expect(await rows()).toMatchObject([{ qty: 2, ...change }]);
  },
);

it.each([{ status: 'cancelled' }, { deletedAt: 'now' }] as const)(
  'starts a new order when the old one is gone: %j',
  async (change) => {
    const { id } = await send();
    await db.update(asoOrders).set(change);
    expect((await send({ id })).id).not.toBe(id);
    expect(await rows()).toHaveLength(2);
  },
);
