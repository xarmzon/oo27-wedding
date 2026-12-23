import {
  ACTIVITY_PER_PAGE,
  type ActivitySearch,
  entryDetails,
  entryName,
  sameArea,
} from '@oo27/core/activity';
import { type Db, schema } from '@oo27/db';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import { namesOf } from './names.ts';

const { auditLog } = schema;

export async function listActivity(db: Db, { area, actor, page }: ActivitySearch) {
  const where = and(
    area && inArray(auditLog.entity, sameArea(area)),
    actor ? eq(auditLog.actorEmail, actor) : undefined,
  );
  const [entries, totals, actors] = await db.batch([
    db
      .select()
      .from(auditLog)
      .where(where)
      .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
      .limit(ACTIVITY_PER_PAGE)
      .offset((page - 1) * ACTIVITY_PER_PAGE),
    db.select({ total: count() }).from(auditLog).where(where),
    db
      .selectDistinct({ actor: auditLog.actorEmail })
      .from(auditLog)
      .orderBy(asc(auditLog.actorEmail)),
  ]);

  const moved = entries.flatMap(({ action, before, after }) =>
    action === 'reorder' ? [before, after].flat().map(String) : [],
  );
  const names = await namesOf(
    db,
    new Set(entries.map(({ entity }) => entity)),
    new Set([...entries.flatMap(({ entityId }) => entityId ?? []), ...moved]),
  );
  const nameOf = (id: string) => names.get(id);

  return {
    rows: entries.map((entry) => ({
      id: entry.id,
      at: entry.createdAt,
      actor: entry.actorEmail,
      action: entry.action,
      area: entry.entity,
      name: entryName(entry, nameOf),
      details: entryDetails(entry, nameOf),
    })),
    total: totals[0]?.total ?? 0,
    actors: actors.map((row) => row.actor),
  };
}
