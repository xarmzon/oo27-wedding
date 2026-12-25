import { getTableName } from 'drizzle-orm';
import * as schema from '../schema/index.ts';
import { ulid } from '../ulid.ts';
import { contentRows } from './content.ts';
import { sampleRows } from './samples.ts';
import { type Insert, insertSql } from './sql.ts';

type Options = { samples: boolean; now?: number };

/** Every INSERT needed to fill an empty database, in an order that satisfies foreign keys. */
export function buildSeed({ samples, now = Date.now() }: Options): string[] {
  const content = contentRows();

  const idsFor = (table: Insert['table']): string[] => {
    const entry = content.find((insert) => insert.table === table);
    if (!entry) throw new Error(`No content for ${getTableName(table)}`);
    const rows = entry.rows.map((row) => ({ ...row, id: ulid(now) }));
    entry.rows = rows;
    return rows.map((row) => row.id);
  };

  const ids = {
    packages: idsFor(schema.asoPackages),
    likely: idsFor(schema.likelyQuestions),
    predictions: idsFor(schema.predictions),
  };

  return [...content, ...(samples ? sampleRows(ids, now) : [])].map(insertSql);
}

/** Empties every table, guests' rows before the content they point to. */
export function buildReset(): string[] {
  const {
    expensePayments,
    songVotes,
    likelyVotes,
    predictionVotes,
    scores,
    guestUploads,
    asoOrders,
    signups,
    wishes,
    songs,
    ...rest
  } = schema;
  const first = [
    expensePayments,
    songVotes,
    likelyVotes,
    predictionVotes,
    scores,
    guestUploads,
    asoOrders,
    signups,
    wishes,
    songs,
  ];
  return [...first, ...Object.values(rest)].map(
    (table) => `delete from \`${getTableName(table)}\``,
  );
}
