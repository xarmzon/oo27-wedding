import type { SaveItem } from '@oo27/core/content';
import { type Db, schema } from '@oo27/db';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { listContent, removeItem, saveItem, savePerGame, setVisible } from './content.ts';
import { listVotes, resetVotes, setAnswer, setRevealed } from './games.ts';
import { createTestDb } from './test-db.ts';

const { auditLog, likelyQuestions, likelyVotes, predictions, predictionVotes, quizQuestions } =
  schema;
const actor = 'kayode@example.com';
const weddingDay = new Date('2027-06-26T06:00:00Z');

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([
    db.delete(quizQuestions),
    db.delete(likelyQuestions),
    db.delete(predictions),
    db.delete(schema.settings),
    db.delete(auditLog),
  ]);
  await db
    .insert(schema.settings)
    .values({ key: 'weddingDateTime', value: '2027-06-26T10:00:00+01:00' });
});

const only = <T>(rows: T[]): T => {
  const [row] = rows;
  if (!row) throw new Error('Nothing there');
  return row;
};
const actions = async () => (await db.select().from(auditLog)).map(({ action }) => action);

async function addQuiz(count: number) {
  const question = { question: 'Where?', options: ['A', 'B'], correctIndex: 0, feedback: 'A!' };
  await db.insert(quizQuestions).values(Array.from({ length: count }, () => question));
  return (await listContent(db)).quiz.map(({ id }) => id);
}

it('keeps enough quiz questions for one game', async () => {
  const [first = '', second = ''] = await addQuiz(6);
  expect(await savePerGame(db, actor, 7)).toBe(false);
  expect((await listContent(db)).perGame).toBe(5);

  expect(await setVisible(db, actor, { kind: 'quiz', id: first, visible: false })).toBe(true);
  expect(await setVisible(db, actor, { kind: 'quiz', id: second, visible: false })).toBe(false);
  expect(await removeItem(db, actor, 'quiz', second)).toBe(false);
  // A hidden one isn't in the game, so it can go.
  expect(await removeItem(db, actor, 'quiz', first)).toBe(true);

  expect(await savePerGame(db, actor, 4)).toBe(true);
  expect(await removeItem(db, actor, 'quiz', second)).toBe(true);
  expect((await listContent(db)).quiz).toHaveLength(4);
});

it('counts votes by option, and resets one question', async () => {
  const [late, cry] = await db
    .insert(likelyQuestions)
    .values([{ question: '…be late?' }, { question: '…cry first?' }])
    .returning();
  if (!late || !cry) throw new Error('Nothing was added');
  await db.insert(likelyVotes).values([
    { questionId: late.id, choice: 1, voterHash: 'a' },
    { questionId: late.id, choice: 1, voterHash: 'b' },
    { questionId: cry.id, choice: 0, voterHash: 'a' },
  ]);
  expect((await listVotes(db)).likely).toEqual({ [late.id]: [0, 2], [cry.id]: [1] });
  await resetVotes(db, actor, late.id);
  await resetVotes(db, actor, late.id);
  expect((await listVotes(db)).likely).toEqual({ [cry.id]: [1] });
  expect(await actions()).toEqual(['reset_votes']);
});

const addPrediction = async () =>
  only(
    await db
      .insert(predictions)
      .values({ question: 'The cake?', options: ['Vanilla', 'Chocolate', 'Red velvet'] })
      .returning(),
  ).id;
const edit = (id: string, options: string[]): SaveItem => ({
  kind: 'predictions',
  id,
  form: { question: 'The cake?', options },
});

it('removes an option only before anyone has voted', async () => {
  const id = await addPrediction();
  expect(await saveItem(db, actor, edit(id, ['Vanilla', 'Chocolate']))).toBe(true);
  await db.insert(predictionVotes).values({ predictionId: id, optionIndex: 1, voterHash: 'a' });
  expect(await saveItem(db, actor, edit(id, ['Vanilla', 'Lemon', 'Coconut']))).toBe(true);
  expect(await saveItem(db, actor, edit(id, ['Vanilla', 'Lemon']))).toBe(false);
});

it('keeps every option once the answer is set', async () => {
  const id = await addPrediction();
  await setAnswer(db, actor, id, 2);
  expect(await saveItem(db, actor, edit(id, ['Vanilla', 'Chocolate']))).toBe(false);
});

it('reveals an answer only on the day, and only when there is one', async () => {
  const id = await addPrediction();
  expect(await setRevealed(db, actor, id, true, weddingDay)).toBe(false);
  expect(await setAnswer(db, actor, id, 3)).toBe(false);
  expect(await setAnswer(db, actor, id, 1)).toBe(true);
  expect(await setRevealed(db, actor, id, true, new Date('2027-06-25T12:00:00Z'))).toBe(false);
  expect(await setRevealed(db, actor, id, true, weddingDay)).toBe(true);
  // A guest has seen it, so it can be corrected but not cleared.
  expect(await setAnswer(db, actor, id, null)).toBe(false);
  expect(await setAnswer(db, actor, id, 0)).toBe(true);
  expect(only((await listContent(db)).predictions)).toMatchObject({
    answerIndex: 0,
    revealed: true,
  });
  expect(await setRevealed(db, actor, id, false)).toBe(true);
  expect(await actions()).toEqual(['update', 'reveal', 'update', 'update']);
});
