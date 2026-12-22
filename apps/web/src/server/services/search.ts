import { or, type SQL, sql } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';

const contains = (column: SQLiteColumn, text: string) =>
  sql`${column} like ${`%${text.replace(/[\\%_]/g, '\\$&')}%`} escape '\\'`;

export function nameOrPhone(
  table: { name: SQLiteColumn; phoneE164: SQLiteColumn },
  q: string | undefined,
): SQL | undefined {
  if (!q) return undefined;
  // People search for 0803…, but numbers are stored as +234803….
  const digits = q.replace(/\D/g, '').replace(/^0/, '');
  return or(
    contains(table.name, q),
    digits.length >= 3 ? contains(table.phoneE164, digits) : undefined,
  );
}
