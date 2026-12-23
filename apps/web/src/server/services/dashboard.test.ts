import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { getDashboard } from './dashboard.ts';
import { createTestDb } from './test-db.ts';

const { asoOrders, asoPackages, signups, wishes } = schema;
const now = new Date('2027-01-10T12:00:00Z');

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  await test.database.batch(buildSeed({ samples: false }).map((sql) => test.database.prepare(sql)));
});
afterAll(() => close());

const guest = (values: Partial<typeof signups.$inferInsert>) => ({
  name: 'Ada',
  partySize: 2,
  fromCity: 'Lagos',
  createdAt: '2027-01-09T10:00:00.000Z',
  ...values,
});

it('starts empty, with every day and memory in place', async () => {
  const empty = await getDashboard(db, now);
  expect(empty).toMatchObject({ signups: 0, coming: 0, whatsapp: 0, plays: 0, latest: [] });
  expect(empty.weddingAt).toContain('2027-06-26');
  expect(empty.vault).toHaveLength(6);
  expect(empty.perDay).toHaveLength(60);
  expect(empty.perDay[0]?.day).toBe('2026-11-12');
  expect(empty.perDay.at(-1)).toEqual({ day: '2027-01-10', signups: 0 });
});

it('counts who is coming, and leaves out declined and deleted guests', async () => {
  await db.insert(signups).values([
    guest({ whatsappOptIn: true }),
    guest({ fromCity: 'Akure', partySize: 5 }),
    guest({ status: 'declined', partySize: 4 }),
    guest({ deletedAt: 'now', partySize: 6, whatsappOptIn: true }),
    // Half past midnight on the 10th in Lagos.
    guest({ createdAt: '2027-01-09T23:30:00.000Z' }),
  ]);
  const board = await getDashboard(db, now);
  expect(board).toMatchObject({ signups: 4, coming: 9, whatsapp: 1 });
  expect(board.cities).toEqual([
    { city: 'Akure', people: 5 },
    { city: 'Lagos', people: 4 },
  ]);
  expect(board.perDay.slice(-2)).toEqual([
    { day: '2027-01-09', signups: 3 },
    { day: '2027-01-10', signups: 1 },
  ]);
});

it('mixes the newest sign-ups, orders and wishes, and counts what is waiting', async () => {
  const [item] = await db.select().from(asoPackages);
  if (!item) throw new Error('No package');
  const order = {
    name: 'Bisi',
    phoneE164: '+2348031234567',
    packageId: item.id,
    qty: 2,
    unitPriceKobo: 100,
    totalKobo: 200,
  };
  await db.insert(asoOrders).values([
    { ...order, createdAt: '2027-01-10T09:00:00.000Z', amountPaidKobo: 50 },
    { ...order, status: 'cancelled', createdAt: '2026-01-01T00:00:00.000Z' },
  ]);
  await db.insert(wishes).values([
    { name: 'Tolu', message: 'Congrats', createdAt: '2027-01-10T10:00:00.000Z' },
    { name: 'Femi', message: 'Joy', status: 'approved', createdAt: '2026-01-01T00:00:00.000Z' },
  ]);
  const board = await getDashboard(db, now);
  expect(board.latest.slice(0, 3).map(({ kind, name }) => [kind, name])).toEqual([
    ['wish', 'Tolu'],
    ['order', 'Bisi'],
    ['signup', 'Ada'],
  ]);
  expect(board.review).toEqual({ wishes: 1, songs: 0, uploads: 0 });
  expect(board.aso).toMatchObject({ orders: 1, units: 2, reservedKobo: 200, paidKobo: 50 });
  expect(board.aso.packages.find(({ id }) => id === item.id)).toMatchObject({ reserved: 2 });
});
