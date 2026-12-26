import { SOON_DAYS } from '@oo27/core/board';
import { toIsoDay } from '@oo27/core/time';
import { type Db, schema } from '@oo27/db';
import { and, asc, count, desc, eq, isNull, lte, ne, type SQL, sql, sum } from 'drizzle-orm';
import { listPackages } from './aso-packages.ts';

const { asoOrders, asoPackages, guestUploads, memories, scores, settings } = schema;
const { signups, songs, tasks, wishes } = schema;

const DAY = 86_400_000;
export const DAYS_SHOWN = 60;
const LATEST = 15;

/** Lagos has no summer time, so it is always an hour ahead of UTC. */
const lagosDay = sql<string>`date(${signups.createdAt}, '+1 hour')`;
const isListed = isNull(signups.deletedAt);
const isComing = and(isListed, ne(signups.status, 'declined'));
const people = sum(signups.partySize).mapWith(Number);

const waiting = (db: Db, table: typeof wishes | typeof songs | typeof guestUploads) =>
  db
    .select({ total: count() })
    .from(table)
    .where(and(isNull(table.deletedAt), eq(table.status, 'pending')) as SQL);

/** Every number on the dashboard, read together so they agree with each other. */
export async function getDashboard(db: Db, now = new Date()) {
  const from = toIsoDay(new Date(now.getTime() - (DAYS_SHOWN - 1) * DAY));
  const [counts, vault, packages, newest] = await Promise.all([
    db.batch([
      db
        .select({
          total: count(),
          whatsapp: sql<number>`coalesce(sum(${signups.whatsappOptIn}), 0)`.mapWith(Number),
        })
        .from(signups)
        .where(isListed),
      db
        .select({ city: signups.fromCity, people })
        .from(signups)
        .where(isComing)
        .groupBy(signups.fromCity)
        .orderBy(desc(people), asc(signups.fromCity)),
      db
        .select({ day: lagosDay, total: count() })
        .from(signups)
        .where(and(isListed, sql`${lagosDay} >= ${from}`))
        .groupBy(lagosDay),
      waiting(db, wishes),
      waiting(db, songs),
      waiting(db, guestUploads),
      db.select({ total: count() }).from(scores),
      db
        .select({ total: count() })
        .from(asoOrders)
        .where(and(isNull(asoOrders.deletedAt), ne(asoOrders.status, 'cancelled'))),
      db
        .select({ value: settings.value })
        .from(settings)
        .where(eq(settings.key, 'weddingDateTime')),
      db
        .select({ id: tasks.id, title: tasks.title, dueOn: tasks.dueOn, status: tasks.status })
        .from(tasks)
        .where(
          and(
            isNull(tasks.deletedAt),
            ne(tasks.status, 'done'),
            lte(tasks.dueOn, toIsoDay(new Date(now.getTime() + SOON_DAYS * DAY))),
          ),
        )
        .orderBy(asc(tasks.dueOn), asc(tasks.id)),
    ]),
    db
      .select({
        id: memories.id,
        n: memories.n,
        title: memories.title,
        unlockAt: memories.unlockAt,
        hasPhoto: sql<number>`${memories.imageKey} is not null`.mapWith(Boolean),
      })
      .from(memories)
      .orderBy(asc(memories.n)),
    listPackages(db),
    db.batch([
      db
        .select({
          id: signups.id,
          at: signups.createdAt,
          name: signups.name,
          people: signups.partySize,
          city: signups.fromCity,
        })
        .from(signups)
        .where(isListed)
        .orderBy(desc(signups.createdAt))
        .limit(LATEST),
      db
        .select({
          id: asoOrders.id,
          at: asoOrders.createdAt,
          name: asoOrders.name,
          qty: asoOrders.qty,
          // D1 drops one of two columns with the same name in a batch.
          package: sql<string>`${asoPackages.name}`.as('package_name'),
        })
        .from(asoOrders)
        .innerJoin(asoPackages, eq(asoPackages.id, asoOrders.packageId))
        .where(isNull(asoOrders.deletedAt))
        .orderBy(desc(asoOrders.createdAt))
        .limit(LATEST),
      db
        .select({
          id: wishes.id,
          at: wishes.createdAt,
          name: wishes.name,
          message: wishes.message,
          status: wishes.status,
        })
        .from(wishes)
        .where(isNull(wishes.deletedAt))
        .orderBy(desc(wishes.createdAt))
        .limit(LATEST),
    ]),
  ]);
  const [totals, cities, days, wishRows, songRows, uploadRows, plays, orderRows, [wedding], due] =
    counts;
  const [guests, orders, notes] = newest;
  const review = {
    wishes: wishRows[0]?.total ?? 0,
    songs: songRows[0]?.total ?? 0,
    uploads: uploadRows[0]?.total ?? 0,
  };
  const total = (key: 'units' | 'reservedKobo' | 'paidKobo') =>
    packages.reduce((all, item) => all + item[key], 0);

  return {
    weddingAt: typeof wedding?.value === 'string' ? wedding.value : null,
    signups: totals[0]?.total ?? 0,
    whatsapp: totals[0]?.whatsapp ?? 0,
    coming: cities.reduce((all, city) => all + city.people, 0),
    cities,
    perDay: Array.from({ length: DAYS_SHOWN }, (_, i) => {
      const day = toIsoDay(new Date(now.getTime() - (DAYS_SHOWN - 1 - i) * DAY));
      return { day, signups: days.find((row) => row.day === day)?.total ?? 0 };
    }),
    aso: {
      orders: orderRows[0]?.total ?? 0,
      units: total('units'),
      reservedKobo: total('reservedKobo'),
      paidKobo: total('paidKobo'),
      packages: packages.map(({ id, name, unitsByStatus }) => {
        const units = Object.fromEntries(unitsByStatus.map((row) => [row.status, row.units]));
        const { reserved = 0, paid = 0, ready = 0, collected = 0 } = units;
        return { id, name, reserved, paid, ready, collected };
      }),
    },
    review,
    /** Cards on the board that are late, or due within a week. */
    due,
    plays: plays[0]?.total ?? 0,
    vault,
    latest: [
      ...guests.map((row) => ({ kind: 'signup' as const, ...row })),
      ...orders.map((row) => ({ kind: 'order' as const, ...row })),
      ...notes.map((row) => ({ kind: 'wish' as const, ...row })),
    ]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, LATEST),
  };
}
