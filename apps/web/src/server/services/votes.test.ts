import { publicApi } from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestDb } from './test-db.ts';
import { getLikely, getPredictions, voteLikely, votePrediction } from './votes.ts';

const { likelyQuestions, likelyVotes, predictions, predictionVotes } = schema;

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([db.delete(likelyQuestions), db.delete(predictions)]);
});

const hash = async (text: string) => `hash of ${text}`;
const voter = (n: number) => `7f1d3c1e-3a0b-4c55-9a55-0d8f0f4b7a0${n}`;
const likely = (id: string, choice: 0 | 1, n: number) =>
  voteLikely(db, { id, choice, device: voter(n), turnstile: 't' }, 'ip', hash);
const predict = (id: string, choice: number, n: number) =>
  votePrediction(db, { id, choice, device: voter(n), turnstile: 't' }, 'ip', hash);

it('counts the first vote of each voter, and tells them what it was', async () => {
  const [late] = await db.insert(likelyQuestions).values({ question: '…be late?' }).returning();
  if (!late) throw new Error('Nothing was added');
  expect(await likely(late.id, 1, 1)).toEqual({ choice: 1, votes: [0, 1] });
  expect(await likely(late.id, 0, 2)).toEqual({ choice: 0, votes: [1, 1] });
  expect(await likely(late.id, 0, 2)).toEqual({ choice: 0, votes: [1, 1] });
  expect(await likely(late.id, 1, 2)).toEqual({ choice: 0, votes: [1, 1] });
  expect(await getLikely(db)).toEqual({ votes: { [late.id]: [1, 1] } });
  const [row] = await db.select().from(likelyVotes);
  expect(row?.voterHash).toBe(await hash(voter(1)));

  await db.update(likelyQuestions).set({ visible: false });
  await expect(likely(late.id, 0, 3)).rejects.toMatchObject({ reason: 'gone' });
  expect(await getLikely(db)).toEqual({ votes: {} });
});

it('keeps the answer and the votes of a prediction secret until the reveal', async () => {
  const [cake] = await db
    .insert(predictions)
    .values({ question: 'The cake?', options: ['Vanilla', 'Chocolate', 'Lemon'], answerIndex: 1 })
    .returning();
  if (!cake) throw new Error('Nothing was added');
  expect(publicApi.votePrediction.output.parse(await predict(cake.id, 1, 1))).toEqual({
    choice: 1,
  });
  await predict(cake.id, 0, 2);
  expect(await predict(cake.id, 0, 1)).toEqual({ choice: 1 });
  await expect(predict(cake.id, 3, 3)).rejects.toMatchObject({ reason: 'gone' });
  expect(await db.select().from(predictionVotes)).toHaveLength(2);
  expect(await getPredictions(db)).toEqual({ revealed: {} });

  await db.update(predictions).set({ revealed: true }).where(eq(predictions.id, cake.id));
  expect(await getPredictions(db)).toEqual({
    revealed: { [cake.id]: { answerIndex: 1, votes: [1, 1, 0] } },
  });
  await expect(predict(cake.id, 0, 3)).rejects.toMatchObject({ reason: 'closed' });
});
