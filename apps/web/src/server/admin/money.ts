import { env } from 'cloudflare:workers';
import {
  expenseIdSchema,
  paymentIdSchema,
  saveBudgetsSchema,
  saveExpenseSchema,
  savePaymentSchema,
  setBoughtSchema,
} from '@oo27/core/expenses';
import { createDb } from '@oo27/db';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as money from '../services/money.ts';

async function orNotFound(done: Promise<boolean>) {
  if (!(await done)) throw notFound();
}

export const getMoney = createServerFn()
  .middleware([requireAdmin])
  .handler(() => money.getMoney(createDb(env.DB)));

export const saveExpense = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveExpenseSchema)
  .handler(({ data, context }) =>
    orNotFound(money.saveExpense(createDb(env.DB), context.adminEmail, data.id, data.form)),
  );

export const setBought = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(setBoughtSchema)
  .handler(({ data, context }) =>
    orNotFound(money.setBought(createDb(env.DB), context.adminEmail, data.id, data.bought)),
  );

export const removeExpense = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(expenseIdSchema)
  .handler(({ data, context }) => money.removeExpense(createDb(env.DB), context.adminEmail, data));

export const restoreExpense = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(expenseIdSchema)
  .handler(({ data, context }) => money.restoreExpense(createDb(env.DB), context.adminEmail, data));

export const savePayment = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(savePaymentSchema)
  .handler(({ data, context }) =>
    orNotFound(
      money.savePayment(createDb(env.DB), context.adminEmail, data.expenseId, data.id, data.form),
    ),
  );

export const removePayment = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(paymentIdSchema)
  .handler(({ data, context }) => money.removePayment(createDb(env.DB), context.adminEmail, data));

export const restorePayment = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(paymentIdSchema)
  .handler(({ data, context }) => money.restorePayment(createDb(env.DB), context.adminEmail, data));

export const saveBudgets = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveBudgetsSchema)
  .handler(({ data, context }) => money.saveBudgets(createDb(env.DB), context.adminEmail, data));
