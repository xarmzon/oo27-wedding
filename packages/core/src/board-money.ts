import { z } from 'zod';
import { statusLabels, type Task } from './board.ts';
import { type Calculation, calculate } from './calculations.ts';
import { taskStatuses } from './enums.ts';
import { type Expense, sum, totalsOf } from './expenses.ts';

const id = z.ulid();

export const linkToCardSchema = z.object({
  kind: z.enum(['expense', 'calculation']),
  id,
  /** Null takes it off its card. */
  taskId: id.nullable(),
});

type Money = { expenses: Expense[]; calculations: Calculation[]; coming: number };

/** What hangs on one card. A calculation is only an idea, so the totals leave it out. */
export function moneyOn(taskId: string, { expenses, calculations, coming }: Money) {
  const mine = expenses.filter(({ card }) => card?.id === taskId);
  return {
    expenses: mine,
    calculations: calculations
      .filter(({ card }) => card?.id === taskId)
      .map((calculation) => ({
        calculation,
        totalKobo: calculate(calculation, coming).totalKobo,
      })),
    ...totalsOf(mine),
  };
}
export type CardMoney = ReturnType<typeof moneyOn>;

/** The money in each column, and what is on no card. */
export function moneyByStatus(tasks: readonly Task[], expenses: Expense[]) {
  const statusOf = new Map(tasks.map(({ id, status }) => [id, status]));
  const columnOf = ({ card }: Expense) => (card && statusOf.get(card.id)) ?? null;
  return [...taskStatuses, null].map((status) => {
    const mine = expenses.filter((expense) => columnOf(expense) === status);
    return {
      status,
      label: status ? statusLabels[status] : 'Not on a card',
      count: mine.length,
      ...totalsOf(mine),
    };
  });
}

/** What a calculation said against the price now, with the biggest difference first. */
export function estimatesOf(expenses: Expense[]) {
  const rows = expenses
    .flatMap(({ id, name, estimateKobo, totalKobo }) =>
      estimateKobo === null
        ? []
        : [{ id, name, estimateKobo, totalKobo, moreKobo: totalKobo - estimateKobo }],
    )
    .toSorted((a, b) => Math.abs(b.moreKobo) - Math.abs(a.moreKobo));
  return {
    rows,
    estimateKobo: sum(rows, ({ estimateKobo }) => estimateKobo),
    totalKobo: sum(rows, ({ totalKobo }) => totalKobo),
    moreKobo: sum(rows, ({ moreKobo }) => moreKobo),
  };
}
