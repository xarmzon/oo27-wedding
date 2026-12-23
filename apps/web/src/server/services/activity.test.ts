import { activitySearchSchema } from '@oo27/core/activity';
import { type Db, schema } from '@oo27/db';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { listActivity } from './activity.ts';
import { listContent, removeItem, reorderItems, saveItem } from './content.ts';
import { addBannedTerm } from './moderation.ts';
import { saveValues } from './settings.ts';
import { createTestDb } from './test-db.ts';

const { auditLog, bannedTerms, faqs, settings } = schema;
const kayode = 'kayode@example.com';
const sayo = 'sayo@example.com';

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([
    db.delete(auditLog),
    db.delete(bannedTerms),
    db.delete(faqs),
    db.delete(settings),
  ]);
});

const list = (search = {}) => listActivity(db, activitySearchSchema.parse(search));
const saveFaq = (question: string, id?: string) =>
  saveItem(db, kayode, { kind: 'faq', id, form: { question, answer: 'Yes', visible: true } });
const faqIds = async () => (await listContent(db)).faq.map(({ id }) => id);

it('says what changed, newest first, using the current name', async () => {
  await saveFaq('When?');
  const [id = ''] = await faqIds();
  await saveFaq('When is it?', id);
  await removeItem(db, sayo, 'faq', id);
  const { rows, total } = await list();
  expect(total).toBe(3);
  expect(rows.map(({ name, action, actor }) => [name, action, actor])).toEqual([
    ['When is it?', 'delete', sayo],
    ['When is it?', 'update', kayode],
    ['When is it?', 'create', kayode],
  ]);
  expect(rows[1]?.details).toEqual([{ label: 'Question', before: 'When?', after: 'When is it?' }]);
});

it('names what was moved', async () => {
  await saveFaq('One');
  await saveFaq('Two');
  await reorderItems(db, kayode, 'faq', (await faqIds()).reverse());
  expect((await list()).rows[0]).toMatchObject({
    name: 'The order',
    details: [{ label: 'Order', before: '1. One\n2. Two', after: '1. Two\n2. One' }],
  });
});

it('filters by section and person', async () => {
  await saveFaq('When?');
  await addBannedTerm(db, sayo, 'rude');
  await saveValues(db, sayo, { city: 'Akure' });
  const names = async (search: object) => (await list(search)).rows.map(({ name }) => name);
  expect(await names({ area: 'faq' })).toEqual(['When?']);
  expect(await names({ actor: sayo })).toEqual(['City', 'rude']);
  expect(await names({ actor: sayo, area: 'faq' })).toEqual([]);
  expect((await list({ area: 'faq' })).actors).toEqual([kayode, sayo]);
});

it('shows 50 at a time, even with more names than one query allows', async () => {
  await db
    .insert(auditLog)
    .values(
      Array.from({ length: 10 }, () => ({ actorEmail: kayode, action: 'hide', entity: 'faq' })),
    );
  for (let i = 0; i < 5; i++) {
    await db.insert(auditLog).values(
      Array.from({ length: 10 }, (_, n) => ({
        actorEmail: kayode,
        action: 'reorder',
        entity: 'faq',
        before: [`${i}-${n}-a`, `${i}-${n}-b`],
        after: [`${i}-${n}-b`, `${i}-${n}-a`],
      })),
    );
  }
  expect((await list()).rows).toHaveLength(50);
  const last = await list({ page: 2 });
  expect(last.rows).toHaveLength(10);
  expect(last.total).toBe(60);
});
