import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { drizzle } from 'drizzle-orm/sqlite-proxy';

export type Insert = { table: SQLiteTable; rows: readonly Record<string, unknown>[] };

// Only used to write SQL, so nothing is ever run. This driver reads its options from the third
// argument and silently ignores `casing` in the second.
const noRows = async () => ({ rows: [] });
const builder = drizzle(noRows, async () => [], { casing: 'snake_case' });

function literal(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'string') return `'${value.replaceAll("'", "''")}'`;
  throw new TypeError(`Can't write ${typeof value} as SQL`);
}

/** Turns rows into one INSERT with its values written in, since `cf d1 raw` takes plain SQL. */
export function insertSql({ table, rows }: Insert): string {
  const { sql, params } = builder
    .insert(table)
    .values([...rows])
    .toSQL();
  const pieces = sql.split('?');
  if (pieces.length !== params.length + 1) throw new Error('Placeholders and values differ');
  return pieces.map((piece, i) => (i === 0 ? piece : literal(params[i - 1]) + piece)).join('');
}
