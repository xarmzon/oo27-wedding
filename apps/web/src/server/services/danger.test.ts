import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { eq, getTableName } from 'drizzle-orm';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { listActivity } from './activity.ts';
import { anonymiseGuests, exportAll, getDangerZone, purgeSamples } from './danger.ts';
import { updateSignup } from './signups.ts';
import { createTestDb } from './test-db.ts';

const { asoOrders, asoPackages, auditLog, faqs, signups, songs, songVotes, wishes } = schema;
const actor = 'kayode@example.com';
const phoneE164 = '+2348031234567';
const none = {
  signups: 0,
  orders: 0,
  wishes: 0,
  songs: 0,
  votes: 0,
  scores: 0,
  expenses: 0,
  budgets: 0,
  calculations: 0,
  tasks: 0,
  notes: 0,
};

let db: Db;
let close: () => Promise<void>;
beforeEach(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  await test.database.batch(buildSeed({ samples: true }).map((sql) => test.database.prepare(sql)));
  const [sample] = await db.select().from(signups);
  const [item] = await db.select().from(asoPackages);
  if (!sample || !item) throw new Error('The seed is empty');
  await db.batch([
    db.insert(signups).values({
      id: 'ada',
      name: 'Ada',
      phoneE164,
      partySize: 2,
      fromCity: 'Lagos',
      whatsappOptIn: true,
      ipHash: 'ip',
    }),
    db.insert(asoOrders).values({
      id: 'order',
      signupId: sample.id,
      name: 'Ada',
      phoneE164,
      packageId: item.id,
      qty: 1,
      unitPriceKobo: 100,
      totalKobo: 100,
      amountPaidKobo: 100,
      paymentRef: 'ADA OKAFOR',
      ipHash: 'ip',
    }),
    db.insert(wishes).values({ id: 'wish', name: 'Ada', message: 'Joy', ipHash: 'ip' }),
    db.insert(songs).values({ id: 'song', title: 'Joy', artist: 'Asa', votes: 2, ipHash: 'ip' }),
    db.insert(songVotes).values([
      { songId: 'song', voterHash: 'real' },
      { songId: 'song', voterHash: 'made-up', isSample: true },
    ]),
  ]);
});
afterEach(() => close());

it('deletes the samples, and nothing a guest or the couple wrote', async () => {
  const content = await db.$count(faqs);
  const { samples } = await getDangerZone(db);
  expect(samples).toMatchObject({
    signups: 40,
    orders: 15,
    expenses: 12,
    budgets: 7,
    calculations: 3,
    tasks: 8,
    notes: 3,
  });

  await purgeSamples(db, actor);
  expect((await getDangerZone(db)).samples).toEqual(none);
  expect(await db.select({ id: signups.id }).from(signups)).toEqual([{ id: 'ada' }]);
  const [order] = await db.select().from(asoOrders);
  expect(order).toMatchObject({ id: 'order', signupId: null });
  expect(await db.select({ id: wishes.id }).from(wishes)).toEqual([{ id: 'wish' }]);
  expect(await db.select({ id: songs.id, votes: songs.votes }).from(songs)).toEqual([
    { id: 'song', votes: 1 },
  ]);
  expect(await db.$count(faqs)).toBe(content);

  const { rows } = await listActivity(db, { page: 1 });
  expect(rows[0]).toMatchObject({ name: 'Sample data', action: 'purge' });
  expect(rows[0]?.details).toContainEqual({ label: 'Sign-ups', before: '40', after: '0' });

  await purgeSamples(db, actor);
  expect(await db.$count(auditLog)).toBe(1);
});

it('exports every row of every table, and records who took it', async () => {
  const file = JSON.parse(await exportAll(db, actor));
  expect(Object.keys(file.tables).sort()).toEqual(Object.values(schema).map(getTableName).sort());
  expect(file.tables.signups).toHaveLength(41);
  expect(file.tables.signups).toContainEqual(expect.objectContaining({ id: 'ada', phoneE164 }));
  const [entry] = (await listActivity(db, { page: 1 })).rows;
  expect(entry).toMatchObject({ name: 'All data', action: 'export', actor });
});

it('keeps guests’ details until the day after the wedding', async () => {
  expect(await anonymiseGuests(db, actor, new Date('2027-06-26T21:00:00Z'))).toBe(false);
  const [ada] = await db.select().from(signups).where(eq(signups.id, 'ada'));
  expect(ada?.phoneE164).toBe(phoneE164);
});

it('leaves no phone number, note or IP code anywhere, but keeps the names', async () => {
  const form = { name: 'Ada', partySize: 3, fromCity: 'Lagos', status: 'confirmed' as const };
  const note = { phone: '08031234567', adminNote: 'Call her sister', whatsappOptIn: true };
  await updateSignup(db, actor, 'ada', { ...form, ...note });

  expect(await anonymiseGuests(db, actor, new Date('2027-06-27T09:00:00Z'))).toBe(true);
  const everything = await exportAll(db, actor);
  for (const secret of [phoneE164, '+447700900', 'sister', 'ADA OKAFOR', '"ipHash": "']) {
    expect(everything).not.toContain(secret);
  }
  const [ada] = await db.select().from(signups).where(eq(signups.id, 'ada'));
  expect(ada).toMatchObject({ name: 'Ada', partySize: 3, whatsappOptIn: false });
  const [order] = await db.select().from(asoOrders).where(eq(asoOrders.id, 'order'));
  expect(order).toMatchObject({ name: 'Ada', amountPaidKobo: 100 });
});
