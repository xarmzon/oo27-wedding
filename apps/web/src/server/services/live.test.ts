import { publicApi } from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { getLive } from './live.ts';
import { createTestDb } from './test-db.ts';

const { asoOrders, asoPackages, memories, settings, signups } = schema;

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  await test.database.batch(buildSeed({ samples: false }).map((sql) => test.database.prepare(sql)));
});
afterAll(() => close());

const at = (iso: string) => getLive(db, new Date(iso));
const set = (key: string, value: unknown) =>
  db
    .insert(settings)
    .values({ key, value, updatedBy: 'test' })
    .onConflictDoUpdate({ target: settings.key, set: { value } });

it('fits the contract, and sends only the memories that are open', async () => {
  const before = await at('2026-12-14T22:59:59Z');
  expect(publicApi.live.output.parse(before)).toEqual(before);
  expect(before.memories).toEqual([]);
  expect((await at('2026-12-14T23:00:00Z')).memories.map(({ n }) => n)).toEqual([1]);
  expect((await at('2027-06-01T00:00:00Z')).memories).toHaveLength(6);
});

it('keeps back a hidden memory, and all of them while the vault is off', async () => {
  const open = async () => (await at('2027-06-01T00:00:00Z')).memories.map(({ n }) => n);
  await db.update(memories).set({ visible: false }).where(eq(memories.n, 2));
  expect(await open()).toEqual([1, 3, 4, 5, 6]);
  await set('memoriesVisible', false);
  expect(await open()).toEqual([]);
  await set('memoriesVisible', true);
  await db.update(memories).set({ visible: true });
});

it('counts everyone but declined and deleted guests, and adds the couple’s own number', async () => {
  const guest = { name: 'Ada', partySize: 3, fromCity: 'Lagos' };
  await db
    .insert(signups)
    .values([
      guest,
      { ...guest, status: 'confirmed' },
      { ...guest, status: 'declined' },
      { ...guest, deletedAt: 'now' },
    ]);
  await set('goingCountOffset', 18);
  expect((await at('2027-01-01T00:00:00Z')).going).toBe('10–24');
  await set('goingCountOffset', 19);
  expect((await at('2027-01-01T00:00:00Z')).going).toBe('25–49');
});

it('keeps the stream link secret until it opens', async () => {
  await set('liveStreamUrl', 'https://example.com/live');
  await set('liveStreamOpensAt', '2027-06-26T09:00:00+01:00');
  expect((await at('2027-06-26T07:59:59Z')).liveStream).toEqual({ isOpen: false, url: null });
  expect((await at('2027-06-26T08:00:00Z')).liveStream).toEqual({
    isOpen: true,
    url: 'https://example.com/live',
  });
});

it('says which aso-ebi is sold out, without counting cancelled orders', async () => {
  const [limited, unlimited] = await db.select().from(asoPackages);
  if (!limited || !unlimited) throw new Error('Not enough packages');
  await db.update(asoPackages).set({ stockLimit: 5 }).where(eq(asoPackages.id, limited.id));
  await db.update(asoPackages).set({ stockLimit: null }).where(eq(asoPackages.id, unlimited.id));
  const order = (packageId: string, qty: number, status: 'reserved' | 'cancelled') => ({
    packageId,
    qty,
    status,
    name: 'Ada',
    phoneE164: '+2348031234567',
    unitPriceKobo: 100,
    totalKobo: qty * 100,
  });
  await db
    .insert(asoOrders)
    .values([
      order(limited.id, 4, 'reserved'),
      order(limited.id, 3, 'cancelled'),
      order(unlimited.id, 50, 'reserved'),
    ]);
  const soldOut = async () => (await at('2027-01-01T00:00:00Z')).asoEbi.soldOut;
  expect(await soldOut()).toEqual([]);
  await db.insert(asoOrders).values(order(limited.id, 1, 'reserved'));
  expect(await soldOut()).toEqual([limited.id]);
});

it('calls a package sold out as soon as we hide it, before the next publish', async () => {
  const [first] = await db.select().from(asoPackages);
  if (!first) throw new Error('No packages');
  await db
    .update(asoPackages)
    .set({ stockLimit: null, active: false })
    .where(eq(asoPackages.id, first.id));
  expect((await at('2027-01-01T00:00:00Z')).asoEbi.soldOut).toEqual([first.id]);
});
