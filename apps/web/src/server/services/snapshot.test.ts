import { contentBlocks, sectionSetting } from '@oo27/core/content';
import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { snapshotResponse } from '../snapshot-response.ts';
import { setAnswer } from './games.ts';
import { saveValues } from './settings.ts';
import { buildSnapshot } from './snapshot.ts';
import { createTestDb } from './test-db.ts';

const worker = vi.hoisted(() => ({ env: {} as Record<string, unknown> }));
vi.mock('cloudflare:workers', () => worker);

const { asoPackages, faqs, predictions } = schema;
const actor = 'kayode@example.com';

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  Object.assign(worker.env, { DB: test.database, BUILD_TOKEN: 'secret' });
  const seed = buildSeed({ samples: true });
  await test.database.batch(seed.map((sql) => test.database.prepare(sql)));
});
afterAll(() => close());

it('holds all the approved content, and no guests', async () => {
  const { takenAt, settings, ...lists } = await buildSnapshot(db);
  expect(takenAt).not.toBeNull();
  expect(settings).toMatchObject({ city: 'Akure, Ondo State', perGame: 5, venue: null });
  expect(
    Object.fromEntries(Object.entries(lists).map(([key, rows]) => [key, rows.length])),
  ).toEqual({
    story: 6,
    memories: 6,
    moments: 6,
    squad: 8,
    faq: 9,
    travelTabs: 4,
    travel: 16,
    colours: 7,
    notes: 12,
    quiz: 15,
    likely: 8,
    predictions: 3,
    puzzle: 3,
    asoPackages: expect.any(Number),
  });
});

it('leaves out what is hidden, deleted or for admins only', async () => {
  const [hidden, deleted] = await db.select().from(faqs);
  await db
    .update(faqs)
    .set({ visible: false })
    .where(eq(faqs.id, hidden?.id ?? ''));
  await db
    .update(faqs)
    .set({ deletedAt: 'now' })
    .where(eq(faqs.id, deleted?.id ?? ''));
  await db.update(asoPackages).set({ stockLimit: 7 });
  const { faq, asoPackages: packages } = await buildSnapshot(db);
  expect(faq).toHaveLength(7);
  expect(Object.keys(faq[0] ?? {}).sort()).toEqual(['answer', 'id', 'question']);
  expect(packages[0]).not.toHaveProperty('stockLimit');
});

it('keeps an answer secret until it is revealed', async () => {
  const [first] = await db.select().from(predictions);
  const id = first?.id ?? '';
  await setAnswer(db, actor, id, 1);
  const answer = async () =>
    (await buildSnapshot(db)).predictions.find((row) => row.id === id)?.answerIndex;
  expect(await answer()).toBeNull();
  await db.update(predictions).set({ revealed: true }).where(eq(predictions.id, id));
  expect(await answer()).toBe(1);
});

it('holds the bank account and venue only while they are shown', async () => {
  const { bank } = (await buildSnapshot(db)).settings;
  expect(bank).not.toBeNull();
  await saveValues(db, actor, {
    bank: { ...bank, visible: false },
    venue: 'The Dome',
    asoEbiMessage: 'Only for admins',
  });
  const hidden = await buildSnapshot(db);
  expect(hidden.settings).toMatchObject({ bank: null, venue: null });
  const everything = JSON.stringify(hidden);
  for (const secret of [bank?.accountNumber ?? 'missing', 'The Dome', 'Only for admins'])
    expect(everything).not.toContain(secret);
});

it.each(contentBlocks)('holds the section only while it is on: %s', async (block) => {
  const before = (await buildSnapshot(db))[block];
  expect(before).not.toEqual([]);
  await saveValues(db, actor, { [sectionSetting(block)]: false });
  expect((await buildSnapshot(db))[block]).toEqual([]);
  await saveValues(db, actor, { [sectionSetting(block)]: true });
  expect((await buildSnapshot(db))[block]).toEqual(before);
});

it('leaves out one hidden card from every section', async () => {
  const tables = {
    story: schema.storyMilestones,
    memories: schema.memories,
    moments: schema.moments,
    travel: schema.travelItems,
    colours: schema.colours,
  };
  for (const [block, table] of Object.entries(tables)) {
    const list = async () => (await buildSnapshot(db))[block as keyof typeof tables];
    const [first, ...rest] = await list();
    await db
      .update(table)
      .set({ visible: false })
      .where(eq(table.id, first?.id ?? ''));
    expect(await list(), block).toEqual(rest);
    await db.update(table).set({ visible: true });
  }
});

it('is given only to the build', async () => {
  const ask = (token?: string) =>
    snapshotResponse(
      new Request('https://example.com/api/content/snapshot', {
        headers: token ? { 'x-build-token': token } : {},
      }),
    );
  expect((await ask()).status).toBe(401);
  expect((await ask('wrong')).status).toBe(401);
  const answer = await ask('secret');
  expect(answer.headers.get('Cache-Control')).toBe('no-store');
  expect(await answer.json()).toHaveProperty('story');
});
