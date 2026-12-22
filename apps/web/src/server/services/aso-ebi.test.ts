import { orderSearchSchema } from '@oo27/core/aso-ebi';
import { type Db, schema } from '@oo27/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  exportOrders,
  listOrders,
  paymentDetails,
  recordPayment,
  removeOrder,
  restoreOrder,
  setOrderStatus,
  updateOrder,
} from './aso-orders.ts';
import {
  listPackages,
  removePackage,
  reorderPackages,
  restorePackage,
  savePackage,
} from './aso-packages.ts';
import { createTestDb } from './test-db.ts';

const { asoOrders, asoPackages, auditLog, settings } = schema;
const actor = 'kayode@example.com';
const search = (values: object = {}) => orderSearchSchema.parse(values);

let db: Db;
let close: () => Promise<void>;
let lace: string;
let fila: string;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());

beforeEach(async () => {
  await db.batch([
    db.delete(asoOrders),
    db.delete(asoPackages),
    db.delete(auditLog),
    db.delete(settings),
  ]);
  const made = await db
    .insert(asoPackages)
    .values([
      {
        name: 'Lace',
        description: 'Gold',
        priceKobo: 1000,
        swatches: [],
        yardsPerUnit: 5,
        sort: 0,
      },
      { name: 'Fila', description: 'Plum', priceKobo: 300, swatches: [], sort: 1 },
    ])
    .returning({ id: asoPackages.id });
  [lace, fila] = made.map(({ id }) => id) as [string, string];
});

async function order(name: string, values: Partial<typeof asoOrders.$inferInsert> = {}) {
  const qty = values.qty ?? 2;
  const [row] = await db
    .insert(asoOrders)
    .values({
      name,
      phoneE164: '+2348031234567',
      packageId: lace,
      unitPriceKobo: 1000,
      totalKobo: 1000 * qty,
      ...values,
      qty,
    })
    .returning({ id: asoOrders.id });
  return row?.id ?? '';
}
const get = async (id: string) =>
  (await db.select().from(asoOrders).where(eq(asoOrders.id, id)))[0];
const actions = async () => (await db.select().from(auditLog)).map(({ action }) => action);
const payment = (amount: number, reference = '') => ({ amount, reference, date: '2027-01-05' });

describe('listOrders', () => {
  beforeEach(async () => {
    await order('Ada', { createdAt: '2027-01-01T10:00:00.000Z' });
    await order('Bola', {
      createdAt: '2027-01-02T10:00:00.000Z',
      packageId: fila,
      status: 'paid',
      amountPaidKobo: 2000,
      phoneE164: '+2348050000070',
    });
    await order('Gone', { deletedAt: '2027-01-02T10:00:00.000Z' });
  });

  it.each([
    [{}, ['Bola', 'Ada']],
    [{ status: 'paid' }, ['Bola']],
    [{ q: 'ad' }, ['Ada']],
    [{ q: '0805' }, ['Bola']],
    [{ page: 2 }, []],
  ])('finds %o', async (values, expected) => {
    const { rows } = await listOrders(db, search(values));
    expect(rows.map(({ name }) => name)).toEqual(expected);
  });

  it('filters by package and names it', async () => {
    const { rows } = await listOrders(db, search({ package: fila }));
    expect(rows).toMatchObject([{ name: 'Bola', packageName: 'Fila' }]);
  });

  it('counts every status, whichever one is chosen', async () => {
    const { totals } = await listOrders(db, search({ status: 'paid' }));
    expect(totals).toHaveLength(2);
    expect(totals).toContainEqual({
      status: 'reserved',
      orders: 1,
      units: 2,
      totalKobo: 2000,
      amountPaidKobo: 0,
    });
  });
});

describe('recordPayment', () => {
  it('adds up payments and moves to paid at the total', async () => {
    const id = await order('Ada');
    await recordPayment(db, actor, id, payment(12, 'GT-1'));
    expect(await get(id)).toMatchObject({ amountPaidKobo: 1200, status: 'reserved' });
    await recordPayment(db, actor, id, payment(8, 'GT-2'));
    expect(await get(id)).toMatchObject({
      amountPaidKobo: 2000,
      status: 'paid',
      paymentRef: 'GT-1, GT-2',
      paidAt: '2027-01-05T11:00:00.000Z',
    });
    expect(await actions()).toEqual(['payment', 'payment']);
  });

  it('counts two payments recorded at the same time', async () => {
    const id = await order('Ada');
    await Promise.all([
      recordPayment(db, actor, id, payment(10)),
      recordPayment(db, actor, id, payment(10)),
    ]);
    expect(await get(id)).toMatchObject({ amountPaidKobo: 2000, status: 'paid' });
  });

  it('refuses a cancelled or missing order', async () => {
    const id = await order('Ada', { status: 'cancelled' });
    expect(await recordPayment(db, actor, id, payment(5))).toBe(false);
    expect(await recordPayment(db, actor, 'nope', payment(5))).toBe(false);
    expect(await actions()).toEqual([]);
  });
});

describe('updateOrder', () => {
  const form = { name: 'Ada', phone: '0803 123 4567', qty: 3, amountPaid: 20, adminNote: '' };

  it('keeps the price from when it was ordered and works out the total', async () => {
    const id = await order('Ada', { status: 'paid', amountPaidKobo: 2000 });
    await db.update(asoPackages).set({ priceKobo: 9999 });
    await updateOrder(db, actor, id, form);
    expect(await get(id)).toMatchObject({ qty: 3, totalKobo: 3000, status: 'reserved' });
  });

  it('corrects a payment typed wrongly', async () => {
    const id = await order('Ada', { status: 'paid', amountPaidKobo: 2000 });
    await updateOrder(db, actor, id, { ...form, qty: 2, amountPaid: 0 });
    expect(await get(id)).toMatchObject({ amountPaidKobo: 0, status: 'reserved' });
  });
});

describe('setOrderStatus', () => {
  it('follows the steps once an order is paid', async () => {
    const id = await order('Ada', { status: 'paid', amountPaidKobo: 2000 });
    for (const status of ['ready', 'collected'] as const) {
      expect(await setOrderStatus(db, actor, id, status)).toBe(true);
      expect((await get(id))?.status).toBe(status);
    }
  });

  it('won’t hand over an order that isn’t paid', async () => {
    const id = await order('Ada', { amountPaidKobo: 500 });
    expect(await setOrderStatus(db, actor, id, 'ready')).toBe(false);
    expect((await get(id))?.status).toBe('reserved');
  });

  it('brings a cancelled order back as paid when it was paid', async () => {
    const id = await order('Ada', { status: 'cancelled', amountPaidKobo: 2000 });
    await setOrderStatus(db, actor, id, 'reserved');
    expect((await get(id))?.status).toBe('paid');
  });
});

it('deletes an order and brings it back', async () => {
  const id = await order('Ada');
  await removeOrder(db, actor, id);
  expect((await listOrders(db, search())).rows).toHaveLength(0);
  await restoreOrder(db, actor, id);
  expect((await listOrders(db, search())).rows).toHaveLength(1);
  expect(await actions()).toEqual(['delete', 'restore']);
});

it('exports money as numbers and dates Excel can sort', async () => {
  await order('Ada', { createdAt: '2027-01-01T23:30:00.000Z', amountPaidKobo: 550 });
  const [, row] = (await exportOrders(db, search())).split('\r\n');
  expect(row).toBe('Ada,0803 123 4567,Lace,2,10,20,5.5,reserved,,,,2027-01-02');
});

describe('paymentDetails', () => {
  it('works before any settings are saved', async () => {
    expect(await paymentDetails(db)).toMatchObject({ deadline: null, bank: null });
  });

  it('reads the deadline, bank and message', async () => {
    await db.insert(settings).values([
      { key: 'asoEbiDeadline', value: '2027-03-31T23:59:59+01:00' },
      { key: 'asoEbiMessage', value: 'Hi {name}' },
      { key: 'bank', value: { accountName: 'A', bankName: 'B', accountNumber: '1' } },
    ]);
    expect(await paymentDetails(db)).toEqual({
      deadline: '2027-03-31T23:59:59+01:00',
      message: 'Hi {name}',
      bank: 'B, 1, A',
    });
  });
});

describe('packages', () => {
  const form = {
    name: 'Gele',
    description: 'Pink',
    price: 120,
    swatches: ['#D9A3BE'],
    yardsPerUnit: null,
    stockLimit: 20,
    active: true,
  };
  const names = async () => (await listPackages(db)).map(({ name }) => name);

  it('adds up money and units without cancelled orders', async () => {
    await order('Ada', { status: 'paid', amountPaidKobo: 2500 });
    await order('Bola', { amountPaidKobo: 500 });
    await order('Chidi', { status: 'cancelled', qty: 9, amountPaidKobo: 700 });
    expect((await listPackages(db))[0]).toMatchObject({
      name: 'Lace',
      orders: 3,
      units: 4,
      reservedKobo: 4000,
      paidKobo: 3000,
      owedKobo: 1500,
      cancelledPaidKobo: 700,
    });
  });

  it('adds one at the end, then changes it', async () => {
    await savePackage(db, actor, undefined, form);
    const added = (await listPackages(db)).at(-1);
    expect(added).toMatchObject({ name: 'Gele', priceKobo: 12_000, stockLimit: 20 });
    await savePackage(db, actor, added?.id, { ...form, name: 'Gele only', active: false });
    expect((await listPackages(db)).at(-1)).toMatchObject({ name: 'Gele only', active: false });
    expect(await actions()).toEqual(['create', 'update']);
  });

  it('changes the order', async () => {
    await reorderPackages(db, actor, [fila, lace]);
    expect(await names()).toEqual(['Fila', 'Lace']);
    await reorderPackages(db, actor, [fila, lace]);
    expect(await actions()).toEqual(['reorder']);
  });

  it('only deletes one nobody has ordered', async () => {
    await order('Ada', { status: 'cancelled' });
    expect(await removePackage(db, actor, lace)).toBe(false);
    expect(await removePackage(db, actor, fila)).toBe(true);
    expect(await names()).toEqual(['Lace']);
    await restorePackage(db, actor, fila);
    expect(await names()).toEqual(['Lace', 'Fila']);
  });
});
