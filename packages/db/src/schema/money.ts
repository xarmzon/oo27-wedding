import type { CalculationLine } from '@oo27/core/calculations';
import { expenseCategories, expenseSides, payers } from '@oo27/core/enums';
import type { BudgetScope } from '@oo27/core/expenses';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { tasks } from './board.ts';
import { base, flag, sample, softDelete } from './columns.ts';

/** What the couple spend. Only for the admin: never in the snapshot or the public API. */

export const calculations = sqliteTable('calculations', {
  ...base,
  name: text().notNull(),
  side: text({ enum: expenseSides }).notNull(),
  category: text({ enum: [...expenseCategories, 'none'] }).notNull(),
  /** Null follows the sign-ups. */
  guests: integer(),
  lines: text({ mode: 'json' }).$type<CalculationLine[]>().notNull(),
  adjustBps: integer().notNull().default(0),
  taskId: text().references(() => tasks.id, { onDelete: 'set null' }),
  note: text(),
  ...sample,
  ...softDelete,
});

export const expenses = sqliteTable('expenses', {
  ...base,
  name: text().notNull(),
  side: text({ enum: expenseSides }).notNull(),
  /** `none` for the groom’s and the bride’s own expenses. */
  category: text({ enum: [...expenseCategories, 'none'] }).notNull(),
  vendor: text(),
  phoneE164: text('phone_e164'),
  qty: integer().notNull(),
  unitPriceKobo: integer().notNull(),
  /** `2027-03-31` */
  dueOn: text(),
  bought: flag(false),
  note: text(),
  estimateKobo: integer(),
  calculationId: text().references(() => calculations.id, { onDelete: 'set null' }),
  calculationLineId: text(),
  taskId: text().references(() => tasks.id, { onDelete: 'set null' }),
  ...sample,
  ...softDelete,
});

export const expensePayments = sqliteTable(
  'expense_payments',
  {
    ...base,
    expenseId: text()
      .notNull()
      .references(() => expenses.id, { onDelete: 'cascade' }),
    amountKobo: integer().notNull(),
    paidOn: text().notNull(),
    paidBy: text({ enum: payers }).notNull(),
    reference: text(),
    ...sample,
    ...softDelete,
  },
  (t) => [index('expense_payments_expense_idx').on(t.expenseId)],
);

export const budgets = sqliteTable('budgets', {
  ...base,
  scope: text().$type<BudgetScope>().notNull().unique(),
  amountKobo: integer().notNull(),
  ...sample,
});
