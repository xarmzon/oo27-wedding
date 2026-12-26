import { calculationFormSchema } from '@oo27/core/calculations';
import {
  budgetFormSchema,
  budgetLines,
  expenseFormSchema,
  expensePaymentFormSchema,
} from '@oo27/core/expenses';
import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { listActivity } from './activity.ts';
import { removeTask, restoreTask } from './board.ts';
import { getLive } from './live.ts';
import {
  addToExpenses,
  getMoney,
  linkToCard,
  removeCalculation,
  removeExpense,
  removePayment,
  restoreCalculation,
  restoreExpense,
  restorePayment,
  saveBudgets,
  saveCalculation,
  saveExpense,
  savePayment,
  setBought,
} from './money.ts';
import { buildSnapshot } from './snapshot.ts';
import { createTestDb } from './test-db.ts';

const {
  asoOrders,
  asoPackages,
  auditLog,
  budgets,
  calculations,
  signups,
  expensePayments,
  expenses,
  tasks,
} = schema;
const actor = 'kayode@example.com';

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  await test.database.batch(buildSeed({ samples: false }).map((sql) => test.database.prepare(sql)));
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([
    db.delete(expensePayments),
    db.delete(expenses),
    db.delete(calculations),
    db.delete(tasks),
    db.delete(signups),
    db.delete(budgets),
    db.delete(asoOrders),
    db.delete(auditLog),
  ]);
});

const form = (values: object = {}) =>
  expenseFormSchema.parse({
    name: 'Secret hall',
    side: 'wedding',
    category: 'venue',
    qty: '2',
    unitPrice: '1,000.50',
    dueOn: '2027-03-01',
    vendor: 'Private vendor',
    vendorPhone: '0803 123 4567',
    bought: false,
    note: '',
    ...values,
  });
const payment = (amount: string, paidBy = 'bride') =>
  expensePaymentFormSchema.parse({ amount, paidOn: '2026-01-05', paidBy, reference: 'REF' });
const limits = (values: object) =>
  budgetFormSchema.parse({
    ...Object.fromEntries(budgetLines([], {}).map(({ scope }) => [scope, ''])),
    ...values,
  });

async function add(values?: object) {
  await saveExpense(db, actor, undefined, form(values));
  const [newest] = (await getMoney(db)).expenses;
  if (!newest) throw new Error('Nothing was saved');
  return newest;
}
const only = async () => (await getMoney(db)).expenses[0];
const log = async () =>
  (await listActivity(db, { page: 1 })).rows.map(({ name, action }) => `${action} ${name}`);

it('saves an expense in kobo, and edits it', async () => {
  const hall = await add();
  expect(hall).toMatchObject({
    unitPriceKobo: 100_050,
    totalKobo: 200_100,
    owedKobo: 200_100,
    phoneE164: '+2348031234567',
    note: null,
  });
  expect(await saveExpense(db, actor, hall.id, form({ qty: '3', vendorPhone: '' }))).toBe(true);
  expect(await only()).toMatchObject({ id: hall.id, totalKobo: 300_150, phoneE164: null });
  expect(await saveExpense(db, actor, 'gone', form())).toBe(false);
  await setBought(db, actor, hall.id, true);
  await setBought(db, actor, hall.id, true);
  expect((await only())?.bought).toBe(true);
  expect((await log()).toSorted()).toEqual([
    'create Secret hall',
    'update Secret hall',
    'update Secret hall',
  ]);
});

it('keeps no category for the groom’s or the bride’s own expense', async () => {
  const hall = await add();
  expect(hall.category).toBe('venue');
  await saveExpense(db, actor, hall.id, form({ side: 'groom' }));
  expect(await only()).toMatchObject({ side: 'groom', category: null });
  const { rows } = await listActivity(db, { page: 1 });
  expect(rows.find(({ action }) => action === 'update')?.details).toEqual([
    { label: 'Whose it is', before: 'Wedding', after: 'Groom' },
    { label: 'Category', before: 'Venue', after: '' },
  ]);
});

it('adds payments up, also after one is edited, deleted or brought back', async () => {
  const { id } = await add();
  await savePayment(db, actor, id, undefined, payment('500'));
  await savePayment(db, actor, id, undefined, payment('250.50', 'groom'));
  const paid = await only();
  expect(paid).toMatchObject({ paidKobo: 75_050, owedKobo: 125_050 });

  const first = paid?.payments.find(({ paidBy }) => paidBy === 'bride')?.id ?? '';
  await savePayment(db, actor, id, first, payment('600'));
  expect((await only())?.paidKobo).toBe(85_050);
  await removePayment(db, actor, first);
  expect((await only())?.paidKobo).toBe(25_050);
  await restorePayment(db, actor, first);
  expect((await only())?.paidKobo).toBe(85_050);

  const other = await add({ name: 'Cake' });
  expect(await savePayment(db, actor, other.id, first, payment('1'))).toBe(false);
  expect(await savePayment(db, actor, 'gone', undefined, payment('1'))).toBe(false);

  const { rows } = await listActivity(db, { page: 1 });
  const edited = rows.find(({ action }) => action === 'payment_update');
  expect(edited).toMatchObject({ name: 'Secret hall', area: 'expense' });
  expect(edited?.details).toEqual([{ label: 'Amount', before: '₦500', after: '₦600' }]);
});

it('deletes an expense with its payments, and Undo brings both back', async () => {
  const { id } = await add();
  await savePayment(db, actor, id, undefined, payment('500'));
  await removeExpense(db, actor, id);
  expect((await getMoney(db)).expenses).toEqual([]);
  expect(await savePayment(db, actor, id, undefined, payment('1'))).toBe(false);
  await restoreExpense(db, actor, id);
  expect(await only()).toMatchObject({ id, paidKobo: 50_000 });
});

it('saves only the budgets that changed, and an empty one goes', async () => {
  await saveBudgets(db, actor, limits({ total: '5,000', category_food: '100' }));
  expect((await getMoney(db)).budgets).toEqual({ total: 500_000, category_food: 10_000 });
  await saveBudgets(db, actor, limits({ total: '6,000' }));
  await saveBudgets(db, actor, limits({ total: '6,000' }));
  expect((await getMoney(db)).budgets).toEqual({ total: 600_000 });
  await saveBudgets(db, actor, { category_food: 200 });
  expect((await getMoney(db)).budgets).toEqual({ total: 600_000, category_food: 20_000 });
  expect((await log()).toSorted()).toEqual([
    'create Food',
    'create Food',
    'create The whole wedding',
    'delete Food',
    'update The whole wedding',
  ]);
});

it('counts what came in from aso-ebi, without cancelled or deleted orders', async () => {
  const [item] = await db.select().from(asoPackages);
  const order = {
    name: 'Ada',
    phoneE164: '+2348031234567',
    packageId: item?.id ?? '',
    qty: 1,
    unitPriceKobo: 1000,
    totalKobo: 1000,
    amountPaidKobo: 700,
  };
  expect((await getMoney(db)).asoPaidKobo).toBe(0);
  await db
    .insert(asoOrders)
    .values([
      order,
      order,
      { ...order, status: 'cancelled' },
      { ...order, deletedAt: '2027-01-01T00:00:00.000Z' },
    ]);
  const money = await getMoney(db);
  expect(money).toMatchObject({ asoPaidKobo: 1400, weddingDay: '2027-06-26', expenses: [] });
});

const sum = (values: object = {}) =>
  calculationFormSchema.parse({
    name: 'Secret feast',
    side: 'wedding',
    category: 'food',
    guests: '',
    lines: [
      { id: '', name: 'Rice', qty: '1', perGuest: true, unitPrice: '4,000' },
      { id: '', name: 'Cooks', qty: '5', perGuest: false, unitPrice: '20,000' },
    ],
    adjust: 'discount',
    percent: '7.5',
    note: '',
    ...values,
  });
const signUp = (partySize: number, values: object = {}) => ({
  name: 'Ada',
  partySize,
  fromCity: 'Lagos',
  ...values,
});

it('saves a calculation, and its items keep their IDs when it is edited', async () => {
  const id = await saveCalculation(db, actor, undefined, sum());
  const [saved] = (await getMoney(db)).calculations;
  expect(saved).toMatchObject({ id, guests: null, adjustBps: -750, category: 'food' });
  const [rice, cooks] = saved?.lines ?? [];
  expect(rice).toMatchObject({ name: 'Rice', qty: 1, perGuest: true, unitPriceKobo: 400_000 });

  const lines = [
    { id: cooks?.id, name: 'Cooks', qty: '6', perGuest: false, unitPrice: '20,000' },
    { id: '', name: 'Cake', qty: '1', perGuest: false, unitPrice: '90,000' },
  ];
  expect(await saveCalculation(db, actor, id ?? '', sum({ lines, adjust: 'none' }))).toBe(id);
  const [edited] = (await getMoney(db)).calculations;
  expect(edited?.adjustBps).toBe(0);
  expect(edited?.lines[0]).toMatchObject({ id: cooks?.id, qty: 6 });
  expect(edited?.lines[1]?.id).toHaveLength(26);
  expect(await saveCalculation(db, actor, 'gone', sum())).toBeNull();

  const { rows } = await listActivity(db, { page: 1 });
  const update = rows.find(({ action }) => action === 'update');
  expect(update).toMatchObject({ name: 'Secret feast', area: 'calculation' });
  expect(update?.details).toContainEqual({
    label: 'Items',
    before: 'Rice: 1 × ₦4,000 for each guest\nCooks: 5 × ₦20,000',
    after: 'Cooks: 6 × ₦20,000\nCake: 1 × ₦90,000',
  });
});

it('turns a calculation into expenses once, with the people coming and the estimate', async () => {
  await db
    .insert(signups)
    .values([signUp(3), signUp(2, { status: 'declined' }), signUp(4, { deletedAt: '2027-01-01' })]);
  const id = (await saveCalculation(db, actor, undefined, sum())) ?? '';
  const { calculations: saved, coming } = await getMoney(db);
  expect(coming).toBe(3);
  const lineIds = saved[0]?.lines.map((line) => line.id) ?? [];

  expect(await addToExpenses(db, actor, id, lineIds.slice(0, 1))).toBe(1);
  expect(await only()).toMatchObject({
    name: 'Rice',
    side: 'wedding',
    category: 'food',
    qty: 3,
    unitPriceKobo: 370_000,
    estimateKobo: 1_110_000,
    calculationId: id,
  });
  expect(await addToExpenses(db, actor, id)).toBe(0);
  expect(await addToExpenses(db, actor, id, lineIds)).toBe(1);
  expect(await addToExpenses(db, actor, id, lineIds)).toBe(0);

  const rice = (await getMoney(db)).expenses.find(({ name }) => name === 'Rice');
  await saveExpense(db, actor, rice?.id, form({ name: 'Rice', category: 'food' }));
  const after = (await getMoney(db)).expenses.find(({ name }) => name === 'Rice');
  expect(after).toMatchObject({ totalKobo: 200_100, estimateKobo: 1_110_000 });
  expect(await addToExpenses(db, actor, 'gone')).toBe(0);
});

it('adds the whole as one expense, which stays when the calculation goes', async () => {
  const id = (await saveCalculation(db, actor, undefined, sum({ guests: '10' }))) ?? '';
  expect(await addToExpenses(db, actor, id)).toBe(1);
  await removeCalculation(db, actor, id);
  expect((await getMoney(db)).calculations).toEqual([]);
  expect(await only()).toMatchObject({ name: 'Secret feast', totalKobo: 12_950_000 });
  expect(await addToExpenses(db, actor, id)).toBe(0);
  await restoreCalculation(db, actor, id);
  expect((await getMoney(db)).calculations).toHaveLength(1);
  await db.delete(calculations);
  expect(await only()).toMatchObject({ calculationId: null, estimateKobo: 12_950_000 });
});

const onCards = async () => {
  const { expenses, calculations } = await getMoney(db);
  return [...expenses, ...calculations].map(({ card }) => card?.title ?? null);
};
const addCard = async (id: string, title: string) => {
  await db.insert(tasks).values({ id, title, side: 'wedding' });
  return id;
};
const HALL = '01HZZZZZZZZZZZZZZZZZZZZZZA';
const FOOD = '01HZZZZZZZZZZZZZZZZZZZZZZB';

it('adds an expense from a card, moves it to another one and takes it off', async () => {
  await addCard(HALL, 'Choose the hall');
  await addCard(FOOD, 'Taste the menu');
  await saveExpense(db, actor, undefined, form(), HALL);
  expect(await onCards()).toEqual(['Choose the hall']);
  const [expense] = (await getMoney(db)).expenses;
  if (!expense) throw new Error('No expense');
  const link = (taskId: string | null, id = expense.id) =>
    linkToCard(db, actor, { kind: 'expense', id, taskId });

  await saveExpense(db, actor, expense.id, form({ name: 'Bigger hall' }));
  expect(await onCards()).toEqual(['Choose the hall']);
  expect(await link(FOOD)).toBe(true);
  expect(await onCards()).toEqual(['Taste the menu']);
  const { rows } = await listActivity(db, { area: 'expense', page: 1 });
  expect(rows[0]?.details).toEqual([
    { label: 'Card', before: 'Choose the hall', after: 'Taste the menu' },
  ]);

  await removeTask(db, actor, FOOD);
  expect(await onCards()).toEqual([null]);
  expect(await link(FOOD)).toBe(false);
  await restoreTask(db, actor, FOOD);
  expect(await onCards()).toEqual(['Taste the menu']);
  await link(null);
  expect(await onCards()).toEqual([null]);
  expect(await link(HALL, HALL)).toBe(false);
});

it('puts what a card’s calculation becomes on the same card', async () => {
  await addCard(HALL, 'Choose the hall');
  const id = await saveCalculation(db, actor, undefined, sum(), HALL);
  if (!id) throw new Error('No calculation');
  await addToExpenses(db, actor, id);
  expect(await onCards()).toEqual(['Choose the hall', 'Choose the hall']);
  await db.delete(tasks);
  expect(await onCards()).toEqual([null, null]);
});

it('never reaches guests', async () => {
  await saveCalculation(db, actor, undefined, sum());
  const { id } = await add({ note: 'Private note' });
  await savePayment(db, actor, id, undefined, payment('123,456'));
  await saveBudgets(db, actor, limits({ total: '7,654,321' }));
  const published = JSON.stringify([
    await buildSnapshot(db),
    await getLive(db, new Date('2027-06-26T12:00:00Z')),
  ]);
  for (const secret of [
    'Secret hall',
    'Secret feast',
    'Private',
    '8031234567',
    '12345600',
    '765432100',
  ]) {
    expect(published).not.toContain(secret);
  }
});
