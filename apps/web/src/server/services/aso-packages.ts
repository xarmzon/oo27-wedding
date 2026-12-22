import { type PackageValues, toKobo } from '@oo27/core/aso-ebi';
import { orderStatuses } from '@oo27/core/enums';
import { type Db, schema, ulid } from '@oo27/db';
import { and, asc, count, eq, isNull, max, sql, sum } from 'drizzle-orm';
import { audit } from './audit.ts';

const { asoOrders, asoPackages } = schema;

const columns = {
  id: asoPackages.id,
  name: asoPackages.name,
  description: asoPackages.description,
  priceKobo: asoPackages.priceKobo,
  swatches: asoPackages.swatches,
  yardsPerUnit: asoPackages.yardsPerUnit,
  stockLimit: asoPackages.stockLimit,
  active: asoPackages.active,
};

const packages = (db: Db) =>
  db
    .select(columns)
    .from(asoPackages)
    .where(isNull(asoPackages.deletedAt))
    .orderBy(asc(asoPackages.sort), asc(asoPackages.id));

/** Every package with its orders by status. The Packages and Summary tabs both read this. */
export async function listPackages(db: Db) {
  const [rows, groups] = await db.batch([
    packages(db),
    db
      .select({
        packageId: asoOrders.packageId,
        status: asoOrders.status,
        orders: count(),
        units: sum(asoOrders.qty).mapWith(Number),
        totalKobo: sum(asoOrders.totalKobo).mapWith(Number),
        amountPaidKobo: sum(asoOrders.amountPaidKobo).mapWith(Number),
        owedKobo: sql`sum(max(0, ${asoOrders.totalKobo} - ${asoOrders.amountPaidKobo}))`.mapWith(
          Number,
        ),
      })
      .from(asoOrders)
      .where(isNull(asoOrders.deletedAt))
      .groupBy(asoOrders.packageId, asoOrders.status),
  ]);
  return rows.map((row) => {
    const own = groups.filter(({ packageId }) => packageId === row.id);
    const live = own.filter(({ status }) => status !== 'cancelled');
    const total = (
      list: typeof own,
      key: 'orders' | 'units' | 'totalKobo' | 'amountPaidKobo' | 'owedKobo',
    ) => list.reduce((all, group) => all + group[key], 0);
    return {
      ...row,
      orders: total(own, 'orders'),
      units: total(live, 'units'),
      unitsByStatus: orderStatuses.map((status) => ({
        status,
        units: own.find((group) => group.status === status)?.units ?? 0,
      })),
      reservedKobo: total(live, 'totalKobo'),
      paidKobo: total(live, 'amountPaidKobo'),
      owedKobo: total(live, 'owedKobo'),
      cancelledPaidKobo: total(own, 'amountPaidKobo') - total(live, 'amountPaidKobo'),
    };
  });
}

const active = (id: string) => and(eq(asoPackages.id, id), isNull(asoPackages.deletedAt));

const findPackage = async (db: Db, id: string) =>
  (await db.select(columns).from(asoPackages).where(active(id)))[0];

export async function savePackage(
  db: Db,
  actor: string,
  id: string | undefined,
  form: PackageValues,
) {
  const { price, ...rest } = form;
  const after = { ...rest, priceKobo: toKobo(price) };
  if (id) {
    const before = await findPackage(db, id);
    if (!before) return false;
    await db.batch([
      db.update(asoPackages).set(after).where(active(id)),
      audit(db, { actor, action: 'update', entity: 'aso_package', entityId: id, before, after }),
    ]);
    return true;
  }
  const [last] = await db.select({ sort: max(asoPackages.sort) }).from(asoPackages);
  const created = ulid();
  await db.batch([
    db.insert(asoPackages).values({ id: created, ...after, sort: (last?.sort ?? -1) + 1 }),
    audit(db, { actor, action: 'create', entity: 'aso_package', entityId: created, after }),
  ]);
  return true;
}

export async function reorderPackages(db: Db, actor: string, ids: string[]) {
  const before = (await packages(db)).map(({ id }) => id);
  const known = new Set(before);
  const asked = [...new Set(ids)].filter((id) => known.has(id));
  const after = [...asked, ...before.filter((id) => !asked.includes(id))];
  const moved = after.filter((id, i) => before[i] !== id);
  const [first] = moved;
  if (!first) return;
  await db.batch([
    audit(db, { actor, action: 'reorder', entity: 'aso_package', entityId: first, before, after }),
    ...after.map((id, sort) => db.update(asoPackages).set({ sort }).where(eq(asoPackages.id, id))),
  ]);
}

/** Orders need their package, so one that has been ordered can only be hidden. */
export async function removePackage(db: Db, actor: string, id: string) {
  const [before, [ordered]] = await Promise.all([
    findPackage(db, id),
    db
      .select({ orders: count() })
      .from(asoOrders)
      .where(and(eq(asoOrders.packageId, id), isNull(asoOrders.deletedAt))),
  ]);
  if (!before || ordered?.orders) return false;
  await db.batch([
    db.update(asoPackages).set({ deletedAt: new Date().toISOString() }).where(active(id)),
    audit(db, { actor, action: 'delete', entity: 'aso_package', entityId: id, before }),
  ]);
  return true;
}

export async function restorePackage(db: Db, actor: string, id: string) {
  await db.batch([
    db.update(asoPackages).set({ deletedAt: null }).where(eq(asoPackages.id, id)),
    audit(db, { actor, action: 'restore', entity: 'aso_package', entityId: id }),
  ]);
}
