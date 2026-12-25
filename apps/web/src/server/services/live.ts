import { isSectionShown } from '@oo27/core/content';
import { goingRange } from '@oo27/core/going';
import type { PublicOutput } from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import {
  and,
  asc,
  eq,
  getTableColumns,
  gte,
  isNotNull,
  isNull,
  lte,
  ne,
  or,
  sql,
  sum,
} from 'drizzle-orm';

const { asoOrders, asoPackages, memories, settings, signups } = schema;

/** The same rule as "People coming" on the dashboard. */
export const peopleComing = (db: Db) =>
  db
    .select({ total: sum(signups.partySize).mapWith(Number) })
    .from(signups)
    .where(and(isNull(signups.deletedAt), ne(signups.status, 'declined')));

/** What changes between publishes, read together. */
export async function getLive(db: Db, now = new Date()): Promise<PublicOutput<'live'>> {
  const { n, title, text, imageKey, imageAlt, unlockAt } = getTableColumns(memories);
  const units = sql<number>`coalesce(sum(${asoOrders.qty}), 0)`;
  const [rows, [people], vault, soldOut] = await db.batch([
    db.select({ key: settings.key, value: settings.value }).from(settings),
    peopleComing(db),
    db
      .select({ n, title, text, imageKey, imageAlt })
      .from(memories)
      .where(
        and(
          eq(memories.visible, true),
          lte(sql`julianday(${unlockAt})`, sql`julianday(${now.toISOString()})`),
        ),
      )
      .orderBy(asc(n)),
    db
      .select({ id: asoPackages.id })
      .from(asoPackages)
      .leftJoin(
        asoOrders,
        and(
          eq(asoOrders.packageId, asoPackages.id),
          isNull(asoOrders.deletedAt),
          ne(asoOrders.status, 'cancelled'),
        ),
      )
      .groupBy(asoPackages.id)
      // The pages still show a package that was just hidden, until the next publish.
      .having(
        or(
          gte(units, asoPackages.stockLimit),
          eq(asoPackages.active, false),
          isNotNull(asoPackages.deletedAt),
        ),
      ),
  ]);
  const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
  const hasPassed = (key: string) => {
    const at = values[key];
    return typeof at === 'string' && Date.parse(at) <= now.getTime();
  };
  const url = typeof values.liveStreamUrl === 'string' ? values.liveStreamUrl : null;
  const isStreaming = url !== null && hasPassed('liveStreamOpensAt');
  return {
    now: now.toISOString(),
    going: goingRange((people?.total ?? 0) + (Number(values.goingCountOffset) || 0)),
    memories: isSectionShown(values, 'memories')
      ? vault.map((memory) => ({ ...memory, imageAlt: memory.imageAlt ?? '' }))
      : [],
    liveStream: { isOpen: isStreaming, url: isStreaming ? url : null },
    uploadsOpen: hasPassed('guestUploadsOpenAt'),
    invitationReleased: values.invitationReleased === true,
    asoEbi: { isOpen: !hasPassed('asoEbiDeadline'), soldOut: soldOut.map(({ id }) => id) },
  };
}
