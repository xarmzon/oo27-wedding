import type { PublicData, PublicOutput } from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import { and, count, eq, isNotNull, isNull } from 'drizzle-orm';
import { Refused } from '../public-write.ts';

const { likelyQuestions, likelyVotes, predictions, predictionVotes } = schema;

type Hash = (text: string) => Promise<string>;

const isAsked = and(eq(likelyQuestions.visible, true), isNull(likelyQuestions.deletedAt));

export async function getLikely(db: Db): Promise<PublicOutput<'likely'>> {
  const rows = await db
    .select({ id: likelyVotes.questionId, choice: likelyVotes.choice, votes: count() })
    .from(likelyVotes)
    .innerJoin(likelyQuestions, eq(likelyQuestions.id, likelyVotes.questionId))
    .where(isAsked)
    .groupBy(likelyVotes.questionId, likelyVotes.choice);
  const votes: PublicOutput<'likely'>['votes'] = {};
  for (const row of rows) {
    const pair = votes[row.id] ?? [0, 0];
    pair[row.choice === 0 ? 0 : 1] = row.votes;
    votes[row.id] = pair;
  }
  return { votes };
}

export async function voteLikely(
  db: Db,
  { id, choice, device }: PublicData<'voteLikely'>,
  _ipHash: string,
  hash: Hash,
): Promise<PublicOutput<'voteLikely'>> {
  const voterHash = await hash(device);
  const [question] = await db
    .select({ id: likelyQuestions.id })
    .from(likelyQuestions)
    .where(and(eq(likelyQuestions.id, id), isAsked));
  if (!question) throw new Refused('gone');

  const mine = and(eq(likelyVotes.questionId, id), eq(likelyVotes.voterHash, voterHash));
  const [, [vote]] = await db.batch([
    db.insert(likelyVotes).values({ questionId: id, choice, voterHash }).onConflictDoNothing(),
    db.select({ choice: likelyVotes.choice }).from(likelyVotes).where(mine),
  ]);
  // An earlier answer can get lost on the way, so a second vote is told what the first one was.
  return {
    choice: vote?.choice === 0 ? 0 : 1,
    votes: (await getLikely(db)).votes[id] ?? [0, 0],
  };
}

/** Only what the couple has revealed. Until then, neither the answer nor the votes leave the server. */
export async function getPredictions(db: Db): Promise<PublicOutput<'predictions'>> {
  const isRevealed = and(
    eq(predictions.revealed, true),
    isNotNull(predictions.answerIndex),
    isNull(predictions.deletedAt),
  );
  const [rows, votes] = await db.batch([
    db
      .select({
        id: predictions.id,
        options: predictions.options,
        answerIndex: predictions.answerIndex,
      })
      .from(predictions)
      .where(isRevealed),
    db
      .select({
        id: predictionVotes.predictionId,
        option: predictionVotes.optionIndex,
        votes: count(),
      })
      .from(predictionVotes)
      .innerJoin(predictions, eq(predictions.id, predictionVotes.predictionId))
      .where(isRevealed)
      .groupBy(predictionVotes.predictionId, predictionVotes.optionIndex),
  ]);
  const countOf = (id: string, option: number) =>
    votes.find((row) => row.id === id && row.option === option)?.votes ?? 0;
  return {
    revealed: Object.fromEntries(
      rows.map(({ id, options, answerIndex }) => [
        id,
        { answerIndex: answerIndex ?? 0, votes: options.map((_, option) => countOf(id, option)) },
      ]),
    ),
  };
}

export async function votePrediction(
  db: Db,
  { id, choice, device }: PublicData<'votePrediction'>,
  _ipHash: string,
  hash: Hash,
): Promise<PublicOutput<'votePrediction'>> {
  const voterHash = await hash(device);
  const [prediction] = await db
    .select({ options: predictions.options, revealed: predictions.revealed })
    .from(predictions)
    .where(and(eq(predictions.id, id), isNull(predictions.deletedAt)));
  if (!prediction || choice >= prediction.options.length) throw new Refused('gone');
  if (prediction.revealed) throw new Refused('closed');

  const mine = and(eq(predictionVotes.predictionId, id), eq(predictionVotes.voterHash, voterHash));
  const [, [vote]] = await db.batch([
    db
      .insert(predictionVotes)
      .values({ predictionId: id, optionIndex: choice, voterHash })
      .onConflictDoNothing(),
    db.select({ choice: predictionVotes.optionIndex }).from(predictionVotes).where(mine),
  ]);
  return { choice: vote?.choice ?? choice };
}
