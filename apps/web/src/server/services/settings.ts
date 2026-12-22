import { type SaveSettings, toForms, toValues } from '@oo27/core/settings';
import { type Db, schema } from '@oo27/db';
import { eq, inArray } from 'drizzle-orm';
import { audit } from './audit.ts';

const { settings } = schema;

export async function getSettings(db: Db) {
  const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
  return toForms(Object.fromEntries(rows.map(({ key, value }) => [key, value])));
}

const sameDate = (a: unknown, b: unknown) =>
  typeof a === 'string' &&
  typeof b === 'string' &&
  /^\d{4}-\d\d-\d\dT/.test(a) &&
  Date.parse(a) === Date.parse(b);

/** Key order doesn't matter, and neither does the time zone a moment is written in. */
function isSame(a: unknown, b: unknown): boolean {
  if (Object.is(a, b) || sameDate(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const [left, right] = [Object.entries(a), Object.entries(b)];
  return (
    left.length === right.length &&
    left.every(([key, value]) => isSame(value, (b as Record<string, unknown>)[key]))
  );
}

/** Saves only what changed, with one line in the history for each. Null removes the setting. */
export async function saveValues(db: Db, actor: string, values: Record<string, unknown>) {
  const rows = await db
    .select({ key: settings.key, value: settings.value })
    .from(settings)
    .where(inArray(settings.key, Object.keys(values)));
  const before = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
  const writes = Object.entries(values)
    .filter(([key, after]) => !isSame(before[key] ?? null, after))
    .flatMap(([key, after]) => {
      const row = { value: after, updatedBy: actor };
      return [
        after === null
          ? db.delete(settings).where(eq(settings.key, key))
          : db
              .insert(settings)
              .values({ key, ...row })
              .onConflictDoUpdate({ target: settings.key, set: row }),
        audit(db, {
          actor,
          action: 'update',
          entity: 'setting',
          entityId: key,
          before: before[key],
          after,
        }),
      ];
    });
  const [first, ...rest] = writes;
  if (first) await db.batch([first, ...rest]);
}

export const saveSettings = (db: Db, actor: string, data: SaveSettings) =>
  saveValues(db, actor, toValues(data));
