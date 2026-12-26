import { canAnonymise, type SampleCounts } from '@oo27/core/danger';
import { type Db, schema } from '@oo27/db';
import { count, eq, getTableName, inArray, isNotNull, ne, sql } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { audit } from './audit.ts';

const {
  asoOrders,
  auditLog,
  budgets,
  calculations,
  expenses,
  likelyVotes,
  notes,
  predictionVotes,
  scores,
  settings,
  tasks,
} = schema;
const { signups, songs, songVotes, wishes } = schema;

const entity = 'all_data';

async function countSamples(db: Db): Promise<SampleCounts> {
  const samplesIn = (table: SQLiteTable & { isSample: SQLiteColumn }) =>
    db.select({ total: count() }).from(table).where(eq(table.isSample, true));
  const rows = await db.batch([
    samplesIn(signups),
    samplesIn(asoOrders),
    samplesIn(wishes),
    samplesIn(songs),
    samplesIn(scores),
    samplesIn(expenses),
    samplesIn(budgets),
    samplesIn(calculations),
    samplesIn(tasks),
    samplesIn(notes),
    samplesIn(songVotes),
    samplesIn(likelyVotes),
    samplesIn(predictionVotes),
  ]);
  const [
    guests,
    orders,
    greetings,
    tracks,
    plays,
    spending,
    limits,
    sums,
    cards,
    jotted,
    ...votes
  ] = rows.map(([row]) => row?.total ?? 0);
  return {
    signups: guests ?? 0,
    orders: orders ?? 0,
    wishes: greetings ?? 0,
    songs: tracks ?? 0,
    scores: plays ?? 0,
    expenses: spending ?? 0,
    budgets: limits ?? 0,
    calculations: sums ?? 0,
    tasks: cards ?? 0,
    notes: jotted ?? 0,
    votes: votes.reduce((all, total) => all + total, 0),
  };
}

async function weddingAt(db: Db) {
  const [row] = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, 'weddingDateTime'));
  return typeof row?.value === 'string' ? row.value : null;
}

export async function getDangerZone(db: Db) {
  const [samples, wedding] = await Promise.all([countSamples(db), weddingAt(db)]);
  return { samples, weddingAt: wedding };
}

/** Every row of every table, read together so they agree with each other. Photos are not in it. */
export async function exportAll(db: Db, actor: string) {
  const tables = Object.values(schema);
  const [first, ...rest] = tables.map((table) => db.select().from(table));
  if (!first) throw new Error('There are no tables');
  const rows = await db.batch([first, ...rest]);
  await audit(db, { actor, action: 'export', entity });
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      tables: Object.fromEntries(tables.map((table, i) => [getTableName(table), rows[i]])),
    },
    null,
    2,
  );
}

export async function purgeSamples(db: Db, actor: string) {
  const removed = await countSamples(db);
  if (Object.values(removed).every((total) => total === 0)) return;
  const votesLeft = sql`(select count(*) from ${songVotes} where ${songVotes.songId} = ${songs.id})`;
  await db.batch([
    db.delete(songVotes).where(eq(songVotes.isSample, true)),
    db.delete(likelyVotes).where(eq(likelyVotes.isSample, true)),
    db.delete(predictionVotes).where(eq(predictionVotes.isSample, true)),
    db.delete(scores).where(eq(scores.isSample, true)),
    db.delete(asoOrders).where(eq(asoOrders.isSample, true)),
    db.delete(signups).where(eq(signups.isSample, true)),
    db.delete(wishes).where(eq(wishes.isSample, true)),
    db.delete(songs).where(eq(songs.isSample, true)),
    db.delete(expenses).where(eq(expenses.isSample, true)),
    db.delete(budgets).where(eq(budgets.isSample, true)),
    db.delete(calculations).where(eq(calculations.isSample, true)),
    db.delete(tasks).where(eq(tasks.isSample, true)),
    db.delete(notes).where(eq(notes.isSample, true)),
    // A real song keeps only its real votes.
    db.update(songs).set({ votes: votesLeft }).where(ne(songs.votes, votesLeft)),
    audit(db, { actor, action: 'purge', entity, after: removed }),
  ]);
}

/** Keeps names, party sizes, wishes and what was paid. Gives back false until the wedding is over. */
export async function anonymiseGuests(db: Db, actor: string, now = new Date()) {
  if (!canAnonymise(await weddingAt(db), now)) return false;
  await db.batch([
    db
      .update(signups)
      .set({ phoneE164: null, whatsappOptIn: false, adminNote: null, ipHash: null }),
    // An order's phone can't be null.
    db.update(asoOrders).set({ phoneE164: '', paymentRef: null, adminNote: null, ipHash: null }),
    db.update(wishes).set({ ipHash: null }).where(isNotNull(wishes.ipHash)),
    db.update(songs).set({ ipHash: null }).where(isNotNull(songs.ipHash)),
    // The log holds copies of the same phone numbers and notes.
    db
      .update(auditLog)
      .set({ before: null, after: null })
      .where(inArray(auditLog.entity, ['signup', 'aso_order'])),
    audit(db, { actor, action: 'anonymise', entity }),
  ]);
  return true;
}
