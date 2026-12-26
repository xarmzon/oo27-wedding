import { expect, it } from 'vitest';
import type { Task } from './board.ts';
import { estimatesOf, moneyByStatus, moneyOn } from './board-money.ts';
import type { Calculation } from './calculations.ts';
import type { TaskStatus } from './enums.ts';
import { type Expense, withTotals } from './expenses.ts';

const card = (id: string) => ({ id, title: id });
const expense = (name: string, naira: number, paid: number, values: Partial<Expense> = {}) =>
  withTotals(
    {
      id: name,
      name,
      side: 'wedding',
      category: 'venue',
      vendor: null,
      phoneE164: null,
      qty: 1,
      unitPriceKobo: naira * 100,
      dueOn: null,
      bought: false,
      note: null,
      estimateKobo: null,
      calculationId: null,
      calculationLineId: null,
      card: null,
      createdAt: '2027-01-01T00:00:00.000Z',
      ...values,
    },
    paid === 0
      ? []
      : [
          {
            id: name,
            amountKobo: paid * 100,
            paidOn: '2027-01-01',
            paidBy: 'both',
            reference: null,
          },
        ],
  );
const task = (id: string, status: TaskStatus) => ({ id, status }) as Task;
const calculation: Calculation = {
  id: 'sum',
  name: 'Sum',
  side: 'wedding',
  category: 'venue',
  guests: null,
  lines: [{ id: 'a', name: 'Plates', qty: 1, perGuest: true, unitPriceKobo: 100 }],
  adjustBps: 0,
  note: null,
  card: card('hall'),
};

it('adds up what is on a card, and leaves its calculations out of the total', () => {
  const expenses = [
    expense('Hall', 900, 300, { card: card('hall') }),
    expense('Chairs', 100, 0, { card: card('hall'), calculationId: 'sum' }),
    expense('Rings', 500, 0),
  ];
  const money = moneyOn('hall', { expenses, calculations: [calculation], coming: 40 });
  expect(money).toMatchObject({ plannedKobo: 100_000, paidKobo: 30_000, owedKobo: 70_000 });
  expect(money.expenses.map(({ name }) => name)).toEqual(['Hall', 'Chairs']);
  expect(money.calculations).toEqual([{ calculation, totalKobo: 4000 }]);
  expect(moneyOn('other', { expenses, calculations: [calculation], coming: 40 })).toMatchObject({
    expenses: [],
    calculations: [],
    plannedKobo: 0,
  });
});

it('adds up each column, and never loses what is on no card', () => {
  const columns = moneyByStatus(
    [task('hall', 'blocked'), task('gown', 'done')],
    [
      expense('Hall', 900, 300, { card: card('hall') }),
      expense('Gown', 200, 200, { card: card('gown') }),
      expense('Rings', 500, 0),
      expense('Gone', 50, 0, { card: card('deleted') }),
    ],
  );
  expect(columns.filter(({ count }) => count > 0)).toMatchObject([
    { status: 'blocked', label: 'Blocked', owedKobo: 60_000 },
    { status: 'done', label: 'Done', owedKobo: 0 },
    { status: null, label: 'Not on a card', count: 2, plannedKobo: 55_000 },
  ]);
});

it('compares estimates with prices, the biggest difference first', () => {
  const { rows, ...totals } = estimatesOf([
    expense('Food', 1000, 0, { estimateKobo: 95_000 }),
    expense('Drinks', 200, 0, { estimateKobo: 50_000 }),
    expense('Rings', 500, 0),
  ]);
  expect(rows.map(({ name, moreKobo }) => [name, moreKobo])).toEqual([
    ['Drinks', -30_000],
    ['Food', 5000],
  ]);
  expect(totals).toEqual({ estimateKobo: 145_000, totalKobo: 120_000, moreKobo: -25_000 });
});
