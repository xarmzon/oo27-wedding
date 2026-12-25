import type { PublicData, PublicOutput } from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import { and, eq, isNull, type SQL, sql } from 'drizzle-orm';
import { Refused } from '../public-write.ts';
import type { Snapshot } from './snapshot.ts';

const { asoOrders, asoPackages, settings } = schema;

type Published = Pick<Snapshot['asoPackages'][number], 'id' | 'priceKobo'>[];

/**
 * Reserves aso-ebi at the price the guest saw, which is the published one. With the ID of an earlier
 * order, that one changes instead, until we take a payment for it or move it on.
 */
export async function order(
  db: Db,
  published: Published,
  { id, packageId, qty, name, phone }: PublicData<'order'>,
  ipHash: string,
  now = new Date(),
): Promise<PublicOutput<'order'>> {
  const [[deadline], [stock], [earlier]] = await db.batch([
    db.select({ at: settings.value }).from(settings).where(eq(settings.key, 'asoEbiDeadline')),
    db
      .select({ limit: asoPackages.stockLimit })
      .from(asoPackages)
      .where(
        and(
          eq(asoPackages.id, packageId),
          eq(asoPackages.active, true),
          isNull(asoPackages.deletedAt),
        ),
      ),
    db
      .select()
      .from(asoOrders)
      .where(and(eq(asoOrders.id, id ?? ''), isNull(asoOrders.deletedAt))),
  ]);
  if (typeof deadline?.at === 'string' && Date.parse(deadline.at) <= now.getTime()) {
    throw new Refused('closed');
  }
  const chosen = published.find((item) => item.id === packageId);
  if (!chosen || !stock) throw new Refused('gone');

  const mine = earlier?.status === 'cancelled' ? undefined : earlier;
  if (mine && (mine.status !== 'reserved' || mine.amountPaidKobo > 0)) throw new Refused('started');

  const unitPriceKobo = mine?.packageId === packageId ? mine.unitPriceKobo : chosen.priceKobo;
  const totalKobo = unitPriceKobo * qty;
  const details = { packageId, name, phoneE164: phone, unitPriceKobo, totalKobo, ipHash };

  const left = sql<number>`${stock.limit} - (
    select coalesce(sum(taken.qty), 0) from aso_orders taken
    where taken.package_id = ${packageId} and taken.id <> ${mine?.id ?? ''}
      and taken.deleted_at is null and taken.status <> 'cancelled')`;
  const saved = await save(
    db,
    mine?.id,
    details,
    qty,
    stock.limit === null ? sql`1` : sql`${left} >= ${qty}`,
  );
  if (saved) return { id: saved, totalKobo };

  const [rest] = await db.select({ left }).from(asoPackages).where(eq(asoPackages.id, packageId));
  const some = rest?.left ?? 0;
  throw new Refused('soldOut', {
    qty: some > 0 ? `Only ${some} left. Try a smaller number.` : 'This one has just sold out.',
  });
}

type Details = Omit<typeof asoOrders.$inferInsert, 'qty'>;

/** Checks the stock in the same statement that saves, so two guests can't both take the last one. */
async function save(db: Db, id: string | undefined, details: Details, qty: number, fits: SQL) {
  if (id) {
    const [changed] = await db
      .update(asoOrders)
      .set({ ...details, qty })
      .where(
        and(
          eq(asoOrders.id, id),
          eq(asoOrders.status, 'reserved'),
          eq(asoOrders.amountPaidKobo, 0),
          fits,
        ),
      )
      .returning({ id: asoOrders.id });
    return changed?.id;
  }
  try {
    const [added] = await db
      .insert(asoOrders)
      // An order must have a quantity, so the database refuses the whole row when this is null.
      .values({ ...details, qty: sql`case when ${fits} then ${qty} end` })
      .returning({ id: asoOrders.id });
    return added?.id;
  } catch (error) {
    if (/NOT NULL constraint failed: aso_orders\.qty/.test(String((error as Error).cause ?? error)))
      return undefined;
    throw error;
  }
}
