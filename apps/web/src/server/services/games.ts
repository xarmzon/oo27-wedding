import { canReveal } from '@oo27/core/games';
import { type Db, schema } from '@oo27/db';
import { and, count, eq, isNull } from 'drizzle-orm';
import { audit } from './audit.ts';

const { likelyVotes, predictions, predictionVotes, settings } = schema;

type Counts = Record<string, number[]>;

/** Turns rows into one list of counts per question, in the order of its options. */
function tally(rows: { id: string; option: number; votes: number }[]): Counts {
  const counts: Counts = {};
  for (const { id, option, votes } of rows) {
    const list = counts[id] ?? [];
    while (list.length <= option) list.push(0);
    list[option] = votes;
    counts[id] = list;
  }
  return counts;
}

export async function listVotes(db: Db) {
  const [likely, predicted] = await db.batch([
    db
      .select({ id: likelyVotes.questionId, option: likelyVotes.choice, votes: count() })
      .from(likelyVotes)
      .groupBy(likelyVotes.questionId, likelyVotes.choice),
    db
      .select({
        id: predictionVotes.predictionId,
        option: predictionVotes.optionIndex,
        votes: count(),
      })
      .from(predictionVotes)
      .groupBy(predictionVotes.predictionId, predictionVotes.optionIndex),
  ]);
  return { likely: tally(likely), predictions: tally(predicted) };
}

export async function resetVotes(db: Db, actor: string, id: string) {
  const before = (await listVotes(db)).likely[id];
  if (!before) return;
  await db.batch([
    db.delete(likelyVotes).where(eq(likelyVotes.questionId, id)),
    audit(db, { actor, action: 'reset_votes', entity: 'likely_question', entityId: id, before }),
  ]);
}

const live = (id: string) => and(eq(predictions.id, id), isNull(predictions.deletedAt));

async function savePrediction(
  db: Db,
  actor: string,
  id: string,
  before: { answerIndex: number | null; revealed: boolean },
  after: { answerIndex?: number | null; revealed?: boolean },
) {
  const action = after.revealed ? 'reveal' : 'update';
  await db.batch([
    db.update(predictions).set(after).where(live(id)),
    audit(db, { actor, action, entity: 'prediction', entityId: id, before, after }),
  ]);
}

const find = async (db: Db, id: string) => {
  const [row] = await db.select().from(predictions).where(live(id));
  return row && { ...row, state: { answerIndex: row.answerIndex, revealed: row.revealed } };
};

export async function setAnswer(db: Db, actor: string, id: string, answerIndex: number | null) {
  const row = await find(db, id);
  if (!row) return false;
  const isKnown = answerIndex === null ? !row.revealed : answerIndex < row.options.length;
  if (!isKnown) return false;
  await savePrediction(db, actor, id, row.state, { answerIndex });
  return true;
}

export async function setRevealed(
  db: Db,
  actor: string,
  id: string,
  revealed: boolean,
  now = new Date(),
) {
  const row = await find(db, id);
  if (!row) return false;
  if (revealed) {
    const [wedding] = await db
      .select({ at: settings.value })
      .from(settings)
      .where(eq(settings.key, 'weddingDateTime'));
    const isTime = typeof wedding?.at === 'string' && canReveal(wedding.at, now);
    if (!isTime || row.answerIndex === null) return false;
  }
  await savePrediction(db, actor, id, row.state, { revealed });
  return true;
}
