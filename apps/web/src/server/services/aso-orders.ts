import {
  canMoveTo,
  defaultPaymentMessage,
  ORDERS_PER_PAGE,
  type OrderSearch,
  type OrderValues,
  type PaymentValues,
  settleStatus,
  toKobo,
} from '@oo27/core/aso-ebi';
import { toCsv } from '@oo27/core/csv';
import type { OrderStatus } from '@oo27/core/enums';
import { formatPhone, normalisePhone } from '@oo27/core/phone';
import { toIsoDay } from '@oo27/core/time';
import { type Db, schema } from '@oo27/db';
import { and, count, desc, eq, inArray, isNull, ne, sql, sum } from 'drizzle-orm';
import { z } from 'zod';
import { audit } from './audit.ts';
import { nameOrPhone } from './search.ts';

const { asoOrders, asoPackages, settings } = schema;

const columns = {
  id: asoOrders.id,
  name: asoOrders.name,
  phoneE164: asoOrders.phoneE164,
  packageId: asoOrders.packageId,
  // D1 batches mix up two columns with the same name, so this one needs its own.
  packageName: sql<string>`${asoPackages.name}`.as('package_name'),
  qty: asoOrders.qty,
  unitPriceKobo: asoOrders.unitPriceKobo,
  totalKobo: asoOrders.totalKobo,
  amountPaidKobo: asoOrders.amountPaidKobo,
  paymentRef: asoOrders.paymentRef,
  paidAt: asoOrders.paidAt,
  status: asoOrders.status,
  adminNote: asoOrders.adminNote,
  createdAt: asoOrders.createdAt,
};

const matching = ({ q, package: packageId }: OrderSearch) =>
  and(
    isNull(asoOrders.deletedAt),
    nameOrPhone(asoOrders, q),
    packageId ? eq(asoOrders.packageId, packageId) : undefined,
  );
const withStatus = (search: OrderSearch) =>
  and(matching(search), search.status ? eq(asoOrders.status, search.status) : undefined);

const orders = (db: Db) =>
  db
    .select(columns)
    .from(asoOrders)
    .innerJoin(asoPackages, eq(asoPackages.id, asoOrders.packageId))
    .$dynamic();
const newestFirst = [desc(asoOrders.createdAt), desc(asoOrders.id)];

export async function listOrders(db: Db, search: OrderSearch) {
  const [rows, totals] = await db.batch([
    orders(db)
      .where(withStatus(search))
      .orderBy(...newestFirst)
      .limit(ORDERS_PER_PAGE)
      .offset((search.page - 1) * ORDERS_PER_PAGE),
    db
      .select({
        status: asoOrders.status,
        orders: count(),
        units: sum(asoOrders.qty).mapWith(Number),
        totalKobo: sum(asoOrders.totalKobo).mapWith(Number),
        amountPaidKobo: sum(asoOrders.amountPaidKobo).mapWith(Number),
      })
      .from(asoOrders)
      .where(matching(search))
      .groupBy(asoOrders.status),
  ]);
  return { rows, totals };
}

const active = (id: string) => and(eq(asoOrders.id, id), isNull(asoOrders.deletedAt));

const findOrder = async (db: Db, id: string) => (await orders(db).where(active(id)))[0];

export async function updateOrder(db: Db, actor: string, id: string, form: OrderValues) {
  const before = await findOrder(db, id);
  const phoneE164 = normalisePhone(form.phone);
  if (!before || !phoneE164) return false;
  const money = {
    totalKobo: before.unitPriceKobo * form.qty,
    amountPaidKobo: toKobo(form.amountPaid),
  };
  const after = {
    name: form.name,
    phoneE164,
    qty: form.qty,
    ...money,
    adminNote: form.adminNote || null,
    status: settleStatus(before.status, money),
  };
  await db.batch([
    db.update(asoOrders).set(after).where(eq(asoOrders.id, id)),
    audit(db, { actor, action: 'update', entity: 'aso_order', entityId: id, before, after }),
  ]);
  return true;
}

export async function recordPayment(db: Db, actor: string, id: string, form: PaymentValues) {
  const before = await findOrder(db, id);
  if (!before || before.status === 'cancelled') return false;
  const amountKobo = toKobo(form.amount);
  const paid = sql`${asoOrders.amountPaidKobo} + ${amountKobo}`;
  await db.batch([
    // Added up by the database, so two payments recorded at once both count.
    db
      .update(asoOrders)
      .set({
        amountPaidKobo: paid,
        status: sql`case when ${asoOrders.status} = 'reserved' and ${paid} >= ${asoOrders.totalKobo} then 'paid' else ${asoOrders.status} end`,
        paymentRef: [before.paymentRef, form.reference].filter(Boolean).join(', ') || null,
        paidAt: new Date(`${form.date}T12:00:00+01:00`).toISOString(),
      })
      .where(and(active(id), ne(asoOrders.status, 'cancelled'))),
    audit(db, {
      actor,
      action: 'payment',
      entity: 'aso_order',
      entityId: id,
      before: { amountPaidKobo: before.amountPaidKobo, status: before.status },
      after: { amountKobo, reference: form.reference, date: form.date },
    }),
  ]);
  return true;
}

export async function setOrderStatus(db: Db, actor: string, id: string, status: OrderStatus) {
  const before = await findOrder(db, id);
  if (!before || !canMoveTo(status, before)) return false;
  const after = { status: settleStatus(status, before) };
  await db.batch([
    db.update(asoOrders).set(after).where(active(id)),
    audit(db, {
      actor,
      action: 'status',
      entity: 'aso_order',
      entityId: id,
      before: { status: before.status },
      after,
    }),
  ]);
  return true;
}

export async function removeOrder(db: Db, actor: string, id: string) {
  const before = await findOrder(db, id);
  if (!before) return;
  await db.batch([
    db.update(asoOrders).set({ deletedAt: new Date().toISOString() }).where(active(id)),
    audit(db, { actor, action: 'delete', entity: 'aso_order', entityId: id, before }),
  ]);
}

export async function restoreOrder(db: Db, actor: string, id: string) {
  await db.batch([
    db.update(asoOrders).set({ deletedAt: null }).where(eq(asoOrders.id, id)),
    audit(db, { actor, action: 'restore', entity: 'aso_order', entityId: id }),
  ]);
}

export async function exportOrders(db: Db, search: OrderSearch) {
  const rows = await orders(db)
    .where(withStatus(search))
    .orderBy(...newestFirst);
  return toCsv(
    [
      'Name',
      'Phone',
      'Package',
      'Quantity',
      'Unit price (₦)',
      'Total (₦)',
      'Paid (₦)',
      'Status',
      'Payment reference',
      'Last paid',
      'Note',
      'Ordered',
    ],
    rows.map((order) => [
      order.name,
      formatPhone(order.phoneE164),
      order.packageName,
      order.qty,
      order.unitPriceKobo / 100,
      order.totalKobo / 100,
      order.amountPaidKobo / 100,
      order.status,
      order.paymentRef,
      order.paidAt && toIsoDay(new Date(order.paidAt)),
      order.adminNote,
      toIsoDay(new Date(order.createdAt)),
    ]),
  );
}

const bankSchema = z.object({
  accountName: z.string(),
  bankName: z.string(),
  accountNumber: z.string(),
});

export async function paymentDetails(db: Db) {
  const rows = await db
    .select({ key: settings.key, value: settings.value })
    .from(settings)
    .where(inArray(settings.key, ['asoEbiDeadline', 'asoEbiMessage', 'bank']));
  const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
  const bank = bankSchema.safeParse(values.bank).data;
  return {
    deadline: z.string().safeParse(values.asoEbiDeadline).data ?? null,
    message: z.string().safeParse(values.asoEbiMessage).data ?? defaultPaymentMessage,
    bank: bank ? `${bank.bankName}, ${bank.accountNumber}, ${bank.accountName}` : null,
  };
}
