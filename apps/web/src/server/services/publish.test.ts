import { noPhoto } from '@oo27/core/photos';
import { type Db, schema } from '@oo27/db';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { listContent, removeItem, reorderItems, saveItem, setVisible } from './content.ts';
import { getPublishStatus, publish } from './publish.ts';
import { saveValues } from './settings.ts';
import { createTestDb } from './test-db.ts';

const { auditLog, faqs, moments, publishLog, settings } = schema;
const actor = 'kayode@example.com';
const start = async () => 'build-1';

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([
    db.delete(auditLog),
    db.delete(faqs),
    db.delete(moments),
    db.delete(publishLog),
    db.delete(settings),
  ]);
});

const saveFaq = (question: string, id?: string) =>
  saveItem(db, actor, { kind: 'faq', id, form: { question, answer: 'Yes', visible: true } });
const changes = async (since: string | null = null) =>
  (await getPublishStatus(db, since)).changes.map(({ area, name, action }) => [area, name, action]);

it('lists each thing once, by its newest name', async () => {
  await saveFaq('When?');
  const id = (await listContent(db)).faq[0]?.id ?? '';
  await saveFaq('When is it?', id);
  await saveItem(db, actor, { kind: 'moments', form: { caption: 'Lagos', photo: noPhoto } });
  expect(await changes()).toEqual([
    ['moment', 'Lagos', 'create'],
    ['faq', 'When is it?', 'create'],
  ]);
  await setVisible(db, actor, { kind: 'faq', id, visible: false });
  expect((await changes())[0]).toEqual(['faq', 'When is it?', 'hide']);
});

it('lists a new order once, and names items that were only hidden', async () => {
  for (const question of ['One', 'Two', 'Three']) await saveFaq(question);
  const ids = (await listContent(db)).faq.map(({ id }) => id);
  const [one = '', two = '', three = ''] = ids;
  await db.delete(auditLog);
  await reorderItems(db, actor, 'faq', [two, one, three]);
  await reorderItems(db, actor, 'faq', [three, two, one]);
  await setVisible(db, actor, { kind: 'faq', id: one, visible: false });
  expect(await changes()).toEqual([
    ['faq', 'One', 'hide'],
    ['faq', null, 'reorder'],
  ]);
});

it('ignores what guests can’t see', async () => {
  await saveFaq('A mistake');
  await removeItem(db, actor, 'faq', (await listContent(db)).faq[0]?.id ?? '');
  await saveValues(db, actor, { asoEbiMessage: 'Hi', goingCountOffset: 4 });
  await db.insert(auditLog).values({ actorEmail: actor, action: 'update', entity: 'signup' });
  expect(await changes()).toEqual([]);
  await saveValues(db, actor, { city: 'Akure' });
  expect(await changes()).toEqual([['setting', 'city', 'update']]);
});

it('counts only what came after the live content', async () => {
  await saveFaq('Before');
  const liveAt = new Date(Date.now() + 5).toISOString();
  await new Promise((resolve) => setTimeout(resolve, 10));
  await saveFaq('After');
  expect(await changes(liveAt)).toEqual([['faq', 'After', 'create']]);
});

it('starts one publish at a time', async () => {
  const liveAt = '2026-01-01T00:00:00.000Z';
  await saveFaq('On its way');
  await new Promise((resolve) => setTimeout(resolve, 5));
  expect(await publish(db, actor, liveAt, start)).toEqual({ ok: true });
  expect(await getPublishStatus(db, liveAt)).toMatchObject({ state: 'building', changes: [] });
  const muchLater = Date.now() + 3_600_000;
  expect(await getPublishStatus(db, liveAt, muchLater)).toMatchObject({
    state: 'late',
    changes: [{ name: 'On its way' }],
  });
  expect(await publish(db, actor, liveAt, start)).toEqual({ ok: false, reason: 'busy' });

  const arrived = new Date(Date.now() + 1000).toISOString();
  expect(await getPublishStatus(db, arrived)).toMatchObject({ state: 'live' });
  expect(await publish(db, actor, arrived, start)).toEqual({ ok: true });
  expect((await db.select().from(publishLog)).map(({ buildId }) => buildId)).toEqual([
    'build-1',
    'build-1',
  ]);
});

it('records nothing when Cloudflare refuses', async () => {
  vi.spyOn(console, 'error').mockImplementationOnce(() => {});
  const refuse = async () => {
    throw new Error('404');
  };
  expect(await publish(db, actor, null, refuse)).toEqual({ ok: false, reason: 'refused' });
  expect(await db.select().from(publishLog)).toEqual([]);
});
