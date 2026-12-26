import { env } from 'cloudflare:workers';
import { linkToCardSchema } from '@oo27/core/board-money';
import {
  addToExpensesSchema,
  calculationIdSchema,
  saveCalculationSchema,
} from '@oo27/core/calculations';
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
    orNotFound(
      money.saveExpense(createDb(env.DB), context.adminEmail, data.id, data.form, data.taskId),
    ),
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

export const saveCalculation = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveCalculationSchema)
  .handler(async ({ data, context }) => {
    const id = await money.saveCalculation(
      createDb(env.DB),
      context.adminEmail,
      data.id,
      data.form,
      data.taskId,
    );
    if (!id) throw notFound();
    return id;
  });

export const removeCalculation = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(calculationIdSchema)
  .handler(({ data, context }) =>
    money.removeCalculation(createDb(env.DB), context.adminEmail, data),
  );

export const restoreCalculation = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(calculationIdSchema)
  .handler(({ data, context }) =>
    money.restoreCalculation(createDb(env.DB), context.adminEmail, data),
  );

export const addToExpenses = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(addToExpensesSchema)
  .handler(({ data, context }) =>
    money.addToExpenses(createDb(env.DB), context.adminEmail, data.id, data.lineIds),
  );

export const linkToCard = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(linkToCardSchema)
  .handler(({ data, context }) =>
    orNotFound(money.linkToCard(createDb(env.DB), context.adminEmail, data)),
  );
