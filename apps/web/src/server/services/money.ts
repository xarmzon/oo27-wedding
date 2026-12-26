import { toKobo } from '@oo27/core/aso-ebi';
import type { linkToCardSchema } from '@oo27/core/board-money';
import { type CalculationValues, expensesFrom } from '@oo27/core/calculations';
import type { ExpenseCategory } from '@oo27/core/enums';
import {
  type BudgetScope,
  type Budgets,
  type BudgetValues,
  type ExpensePaymentValues,
  type ExpenseValues,
  withTotals,
} from '@oo27/core/expenses';
import { normalisePhone } from '@oo27/core/phone';
import { toIsoDay } from '@oo27/core/time';
import { type Db, schema, ulid } from '@oo27/db';
import { and, asc, desc, eq, isNull, ne, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { audit } from './audit.ts';
import { peopleComing } from './live.ts';

const { asoOrders, budgets, calculations, expensePayments, expenses, settings, tasks } = schema;

const expenseColumns = {
  id: expenses.id,
  name: expenses.name,
  side: expenses.side,
  category: expenses.category,
  vendor: expenses.vendor,
  phoneE164: expenses.phoneE164,
  qty: expenses.qty,
  unitPriceKobo: expenses.unitPriceKobo,
  dueOn: expenses.dueOn,
  bought: expenses.bought,
  note: expenses.note,
  estimateKobo: expenses.estimateKobo,
  calculationId: expenses.calculationId,
  calculationLineId: expenses.calculationLineId,
  taskId: expenses.taskId,
  createdAt: expenses.createdAt,
};
const paymentColumns = {
  id: expensePayments.id,
  expenseId: expensePayments.expenseId,
  amountKobo: expensePayments.amountKobo,
  paidOn: expensePayments.paidOn,
  paidBy: expensePayments.paidBy,
  reference: expensePayments.reference,
};

const calculationColumns = {
  id: calculations.id,
  name: calculations.name,
  side: calculations.side,
  category: calculations.category,
  guests: calculations.guests,
  lines: calculations.lines,
  adjustBps: calculations.adjustBps,
  note: calculations.note,
  taskId: calculations.taskId,
};

const NO_CATEGORY = 'none';
const known = <Row extends { category: ExpenseCategory | typeof NO_CATEGORY }>(row: Row) => ({
  ...row,
  category: row.category === NO_CATEGORY ? null : row.category,
});

/** D1 drops one of two columns with the same name in a batch, so the title has a name of its own. */
const cardTitle = sql<string | null>`${tasks.title}`.as('card_title');
/** A deleted card counts as none, and comes back with Undo. */
const withCard = <Row extends { taskId: string | null; cardTitle: string | null }>({
  taskId,
  cardTitle: title,
  ...row
}: Row) => ({ ...row, card: taskId && title !== null ? { id: taskId, title } : null });

/** The whole budget in one read. A wedding has a few hundred expenses at most, so the page sorts and adds up. */
export async function getMoney(db: Db) {
  const [rows, payments, limits, [aso], [wedding], sums, [people]] = await db.batch([
    db
      .select({ ...expenseColumns, cardTitle })
      .from(expenses)
      .leftJoin(tasks, and(eq(tasks.id, expenses.taskId), isNull(tasks.deletedAt)))
      .where(isNull(expenses.deletedAt))
      .orderBy(desc(expenses.createdAt), desc(expenses.id)),
    db
      .select(paymentColumns)
      .from(expensePayments)
      .where(isNull(expensePayments.deletedAt))
      .orderBy(asc(expensePayments.paidOn), asc(expensePayments.id)),
    db.select({ scope: budgets.scope, amountKobo: budgets.amountKobo }).from(budgets),
    db
      .select({
        paidKobo: sql<number>`coalesce(sum(${asoOrders.amountPaidKobo}), 0)`.mapWith(Number),
      })
      .from(asoOrders)
      .where(and(isNull(asoOrders.deletedAt), ne(asoOrders.status, 'cancelled'))),
    db.select({ value: settings.value }).from(settings).where(eq(settings.key, 'weddingDateTime')),
    db
      .select({ ...calculationColumns, cardTitle })
      .from(calculations)
      .leftJoin(tasks, and(eq(tasks.id, calculations.taskId), isNull(tasks.deletedAt)))
      .where(isNull(calculations.deletedAt))
      .orderBy(desc(calculations.createdAt), desc(calculations.id)),
    peopleComing(db),
  ]);
  return {
    expenses: rows.map((row) =>
      withTotals(
        withCard(known(row)),
        payments.filter(({ expenseId }) => expenseId === row.id),
      ),
    ),
    budgets: Object.fromEntries(
      limits.map(({ scope, amountKobo }) => [scope, amountKobo]),
    ) as Budgets,
    calculations: sums.map((row) => withCard(known(row))),
    /** What a calculation counts when it follows the sign-ups. */
    coming: people?.total ?? 0,
    asoPaidKobo: aso?.paidKobo ?? 0,
    weddingDay: typeof wedding?.value === 'string' ? toIsoDay(new Date(wedding.value)) : null,
  };
}

const activeExpense = (id: string) => and(eq(expenses.id, id), isNull(expenses.deletedAt));
const activePayment = (id: string) =>
  and(eq(expensePayments.id, id), isNull(expensePayments.deletedAt));

const findCard = async (db: Db, id: string | null | undefined) =>
  id
    ? (
        await db
          .select({ id: tasks.id, title: tasks.title })
          .from(tasks)
          .where(and(eq(tasks.id, id), isNull(tasks.deletedAt)))
      )[0]
    : undefined;

/** Puts an expense or a calculation on a card, or takes it off with null. */
export async function linkToCard(
  db: Db,
  actor: string,
  { kind, id, taskId }: z.output<typeof linkToCardSchema>,
) {
  const table = kind === 'expense' ? expenses : calculations;
  const isActive = and(eq(table.id, id), isNull(table.deletedAt));
  const [row] = await db.select({ taskId: table.taskId }).from(table).where(isActive);
  const card = await findCard(db, taskId);
  if (!row || (taskId && !card)) return false;
  if (row.taskId === taskId) return true;
  const was = await findCard(db, row.taskId);
  await db.batch([
    db.update(table).set({ taskId }).where(isActive),
    audit(db, {
      actor,
      action: 'update',
      entity: kind,
      entityId: id,
      before: { card: was?.title ?? null },
      after: { card: card?.title ?? null },
    }),
  ]);
  return true;
}

async function findExpense(db: Db, id: string) {
  const [row] = await db.select(expenseColumns).from(expenses).where(activeExpense(id));
  return row && known(row);
}
const findPayment = async (db: Db, id: string) =>
  (await db.select(paymentColumns).from(expensePayments).where(activePayment(id)))[0];

export async function saveExpense(
  db: Db,
  actor: string,
  id: string | undefined,
  form: ExpenseValues,
  taskId?: string,
) {
  const after = {
    name: form.name,
    side: form.side,
    category: (form.side === 'wedding' && form.category) || null,
    qty: form.qty,
    unitPriceKobo: toKobo(form.unitPrice),
    dueOn: form.dueOn || null,
    vendor: form.vendor || null,
    phoneE164: normalisePhone(form.vendorPhone),
    bought: form.bought,
    note: form.note || null,
  };
  const row = { ...after, category: after.category ?? NO_CATEGORY } as const;
  if (id) {
    const before = await findExpense(db, id);
    if (!before) return false;
    await db.batch([
      db.update(expenses).set(row).where(activeExpense(id)),
      audit(db, { actor, action: 'update', entity: 'expense', entityId: id, before, after }),
    ]);
    return true;
  }
  const created = ulid();
  const card = await findCard(db, taskId);
  await db.batch([
    db.insert(expenses).values({ id: created, ...row, taskId: card?.id }),
    audit(db, {
      actor,
      action: 'create',
      entity: 'expense',
      entityId: created,
      after: { ...after, card: card?.title },
    }),
  ]);
  return true;
}

export async function setBought(db: Db, actor: string, id: string, bought: boolean) {
  const before = await findExpense(db, id);
  if (!before) return false;
  if (before.bought === bought) return true;
  await db.batch([
    db.update(expenses).set({ bought }).where(activeExpense(id)),
    audit(db, {
      actor,
      action: 'update',
      entity: 'expense',
      entityId: id,
      before: { bought: before.bought },
      after: { bought },
    }),
  ]);
  return true;
}

export async function removeExpense(db: Db, actor: string, id: string) {
  const before = await findExpense(db, id);
  if (!before) return;
  await db.batch([
    db.update(expenses).set({ deletedAt: new Date().toISOString() }).where(activeExpense(id)),
    audit(db, { actor, action: 'delete', entity: 'expense', entityId: id, before }),
  ]);
}

export async function restoreExpense(db: Db, actor: string, id: string) {
  await db.batch([
    db.update(expenses).set({ deletedAt: null }).where(eq(expenses.id, id)),
    audit(db, { actor, action: 'restore', entity: 'expense', entityId: id }),
  ]);
}

export async function savePayment(
  db: Db,
  actor: string,
  expenseId: string,
  id: string | undefined,
  form: ExpensePaymentValues,
) {
  const after = {
    amountKobo: toKobo(form.amount),
    paidOn: form.paidOn,
    paidBy: form.paidBy,
    reference: form.reference || null,
  };
  const entry = { actor, entity: 'expense', entityId: expenseId, after };
  if (id) {
    const payment = await findPayment(db, id);
    if (payment?.expenseId !== expenseId) return false;
    const { id: _, expenseId: __, ...before } = payment;
    await db.batch([
      db.update(expensePayments).set(after).where(activePayment(id)),
      audit(db, { ...entry, action: 'payment_update', before }),
    ]);
    return true;
  }
  if (!(await findExpense(db, expenseId))) return false;
  await db.batch([
    db.insert(expensePayments).values({ expenseId, ...after }),
    audit(db, { ...entry, action: 'payment' }),
  ]);
  return true;
}

export async function removePayment(db: Db, actor: string, id: string) {
  const payment = await findPayment(db, id);
  if (!payment) return;
  const { id: _, expenseId: entityId, ...before } = payment;
  await db.batch([
    db
      .update(expensePayments)
      .set({ deletedAt: new Date().toISOString() })
      .where(activePayment(id)),
    audit(db, { actor, action: 'payment_delete', entity: 'expense', entityId, before }),
  ]);
}

export async function restorePayment(db: Db, actor: string, id: string) {
  const [payment] = await db
    .select({ expenseId: expensePayments.expenseId })
    .from(expensePayments)
    .where(eq(expensePayments.id, id));
  if (!payment) return;
  await db.batch([
    db.update(expensePayments).set({ deletedAt: null }).where(eq(expensePayments.id, id)),
    audit(db, {
      actor,
      action: 'payment_restore',
      entity: 'expense',
      entityId: payment.expenseId,
    }),
  ]);
}

/** Records only the budgets that changed. */
export async function saveBudgets(db: Db, actor: string, form: BudgetValues) {
  const saved = await db
    .select({ scope: budgets.scope, amountKobo: budgets.amountKobo })
    .from(budgets);
  const before = new Map(saved.map(({ scope, amountKobo }) => [scope, amountKobo]));
  const changes = (Object.entries(form) as [BudgetScope, number | null][]).flatMap(
    ([scope, amount]) => {
      const was = before.get(scope) ?? null;
      const is = amount === null ? null : toKobo(amount);
      if (was === is) return [];
      return [
        is === null
          ? db.delete(budgets).where(eq(budgets.scope, scope))
          : db
              .insert(budgets)
              .values({ scope, amountKobo: is })
              .onConflictDoUpdate({
                target: budgets.scope,
                set: { amountKobo: is, isSample: false },
              }),
        audit(db, {
          actor,
          action: was === null ? 'create' : is === null ? 'delete' : 'update',
          entity: 'budget',
          entityId: scope,
          before: was === null ? null : { budgetKobo: was },
          after: is === null ? null : { budgetKobo: is },
        }),
      ];
    },
  );
  const [first, ...rest] = changes;
  if (first) await db.batch([first, ...rest]);
}

const activeCalculation = (id: string) =>
  and(eq(calculations.id, id), isNull(calculations.deletedAt));

async function findCalculation(db: Db, id: string) {
  const [row] = await db.select(calculationColumns).from(calculations).where(activeCalculation(id));
  return row && known(row);
}

/** Gives back its ID, or null when it was deleted in the meantime. */
export async function saveCalculation(
  db: Db,
  actor: string,
  id: string | undefined,
  form: CalculationValues,
  taskId?: string,
) {
  const sign = { none: 0, extra: 100, discount: -100 }[form.adjust];
  const after = {
    name: form.name,
    side: form.side,
    category: (form.side === 'wedding' && form.category) || null,
    guests: form.guests,
    lines: form.lines.map(({ id, unitPrice, ...line }) => ({
      ...line,
      id: id || ulid(),
      unitPriceKobo: toKobo(unitPrice),
    })),
    adjustBps: Math.round(sign * (form.percent ?? 0)),
    note: form.note || null,
  };
  const row = { ...after, category: after.category ?? NO_CATEGORY } as const;
  if (id) {
    const before = await findCalculation(db, id);
    if (!before) return null;
    await db.batch([
      db.update(calculations).set(row).where(activeCalculation(id)),
      audit(db, { actor, action: 'update', entity: 'calculation', entityId: id, before, after }),
    ]);
    return id;
  }
  const created = ulid();
  const card = await findCard(db, taskId);
  await db.batch([
    db.insert(calculations).values({ id: created, ...row, taskId: card?.id }),
    audit(db, {
      actor,
      action: 'create',
      entity: 'calculation',
      entityId: created,
      after: { ...after, card: card?.title },
    }),
  ]);
  return created;
}

export async function removeCalculation(db: Db, actor: string, id: string) {
  const before = await findCalculation(db, id);
  if (!before) return;
  await db.batch([
    db
      .update(calculations)
      .set({ deletedAt: new Date().toISOString() })
      .where(activeCalculation(id)),
    audit(db, { actor, action: 'delete', entity: 'calculation', entityId: id, before }),
  ]);
}

export async function restoreCalculation(db: Db, actor: string, id: string) {
  await db.batch([
    db.update(calculations).set({ deletedAt: null }).where(eq(calculations.id, id)),
    audit(db, { actor, action: 'restore', entity: 'calculation', entityId: id }),
  ]);
}

/** Gives back how many expenses it made. What is already in the expenses is left out. */
export async function addToExpenses(db: Db, actor: string, id: string, lineIds?: string[]) {
  const calculation = await findCalculation(db, id);
  if (!calculation) return 0;
  const [links, [people]] = await db.batch([
    db
      .select({
        calculationId: expenses.calculationId,
        calculationLineId: expenses.calculationLineId,
      })
      .from(expenses)
      .where(and(eq(expenses.calculationId, id), isNull(expenses.deletedAt))),
    peopleComing(db),
  ]);
  const made = expensesFrom(calculation, people?.total ?? 0, links, lineIds);
  const [first, ...rest] = made.flatMap((item) => {
    const created = ulid();
    const after = {
      ...item,
      side: calculation.side,
      category: calculation.category,
      estimateKobo: item.qty * item.unitPriceKobo,
    };
    return [
      db.insert(expenses).values({
        id: created,
        ...after,
        category: calculation.category ?? NO_CATEGORY,
        calculationId: id,
        // What a card’s calculation becomes belongs to that card too.
        taskId: calculation.taskId,
      }),
      audit(db, { actor, action: 'create', entity: 'expense', entityId: created, after }),
    ];
  });
  if (first) await db.batch([first, ...rest]);
  return made.length;
}
