import { describe, expect, it } from 'vitest';
import {
  type Budgets,
  budgetFormSchema,
  budgetLabel,
  budgetLines,
  budgetSums,
  budgetsAfter,
  byMonth,
  dueAround,
  dueNext,
  type Expense,
  type ExpensePayment,
  expenseFormSchema,
  expensePaymentFormSchema,
  expenseStatus,
  expensesCsv,
  filterExpenses,
  moneySearchSchema,
  paidByPerson,
  totalsOf,
  withTotals,
} from './expenses.ts';

const today = '2027-01-10';

function expense(values: Partial<Expense> & { paid?: [number, string?][] } = {}): Expense {
  const { paid = [], ...rest } = values;
  return withTotals(
    {
      id: 'x',
      name: 'Hall',
      side: 'wedding',
      category: 'venue',
      vendor: null,
      phoneE164: null,
      qty: 1,
      unitPriceKobo: 1000,
      dueOn: null,
      bought: false,
      note: null,
      estimateKobo: null,
      calculationId: null,
      calculationLineId: null,
      card: null,
      createdAt: '2027-01-01T00:00:00.000Z',
      ...rest,
    },
    paid.map(
      ([amountKobo, paidOn = '2027-01-05'], i): ExpensePayment => ({
        id: String(i),
        amountKobo,
        paidOn,
        paidBy: i === 0 ? 'groom' : 'bride',
        reference: null,
      }),
    ),
  );
}

const form = {
  name: 'Rice',
  side: 'wedding',
  category: 'food',
  qty: '1,000',
  unitPrice: '6,500.50',
  dueOn: '',
  vendor: '',
  vendorPhone: '',
  bought: false,
  note: '',
};
const errorsIn = (values: object) =>
  expenseFormSchema.safeParse({ ...form, ...values }).error?.issues.map(({ message }) => message);

describe('forms', () => {
  it('reads the numbers as they are typed', () => {
    expect(expenseFormSchema.parse(form)).toMatchObject({ qty: 1000, unitPrice: 6500.5 });
  });

  it.each([
    [{ name: ' ' }, 'Enter a name'],
    [{ category: '' }, 'Choose a category'],
    [{ side: 'nobody' }, 'Choose one'],
    [{ qty: '0' }, 'At least 1'],
    [{ unitPrice: '' }, 'Enter an amount'],
    [{ unitPrice: '0' }, 'Enter more than ₦0'],
    [{ qty: '100,000', unitPrice: '100,000,000' }, 'The total is too much'],
    [{ dueOn: '0027-06-01' }, 'Check the year'],
    [{ vendorPhone: '0803' }, 'Enter a full number'],
  ])('refuses %o', (values, message) => {
    expect(errorsIn(values)).toEqual([message]);
  });

  it('needs a category only for what is shared', () => {
    expect(errorsIn({ side: 'groom', category: '' })).toBeUndefined();
  });

  it('refuses a payment that has not happened yet', () => {
    const payment = { amount: '10', paidOn: '2029-01-01', paidBy: 'groom', reference: '' };
    expect(expensePaymentFormSchema.safeParse(payment).success).toBe(false);
    expect(expensePaymentFormSchema.safeParse({ ...payment, paidOn: '2025-02-01' }).success).toBe(
      true,
    );
  });

  it('reads an empty budget as none, and ₦0 as a budget', () => {
    const empty = Object.fromEntries(budgetLines([], {}).map(({ scope }) => [scope, '']));
    const values = budgetFormSchema.parse({ ...empty, total: '0' });
    expect(values).toMatchObject({ total: 0, side_groom: null });
  });
});

it('works out what is paid and owed, and never owes less than nothing', () => {
  const part = expense({ qty: 3, paid: [[500], [700]] });
  expect(part).toMatchObject({
    totalKobo: 3000,
    paidKobo: 1200,
    owedKobo: 1800,
    plannedKobo: 3000,
  });
  const over = expense({ paid: [[1500]] });
  expect(over).toMatchObject({ totalKobo: 1000, owedKobo: 0, plannedKobo: 1500 });
  expect(totalsOf([part, over])).toEqual({ plannedKobo: 4500, paidKobo: 2700, owedKobo: 1800 });
});

it.each([
  [{}, 'unpaid'],
  [{ dueOn: today }, 'unpaid'],
  [{ dueOn: '2027-01-09' }, 'overdue'],
  [{ paid: [[1]] as [number][] }, 'part'],
  [{ dueOn: '2027-01-09', paid: [[1000]] as [number][] }, 'paid'],
])('%o is %s', (values, status) => {
  expect(expenseStatus(expense(values), today)).toBe(status);
});

it('filters, counts and sorts', () => {
  const list = [
    expense({ id: 'gown', name: 'Gown', side: 'bride', category: null, bought: true }),
    expense({ id: 'band', name: 'Band', vendor: 'Ade & Sons', dueOn: '2027-01-02' }),
    expense({ id: 'hall', unitPriceKobo: 9000, dueOn: '2027-02-01', phoneE164: '+2348031234567' }),
    expense({ id: 'done', name: 'Cake', paid: [[1000]], dueOn: '2026-01-01' }),
  ];
  const ids = (search: object) => {
    const { rows } = filterExpenses(list, moneySearchSchema.parse(search), today);
    return rows.map(({ id }) => id);
  };
  expect(ids({})).toEqual(['gown', 'band', 'hall', 'done']);
  expect(ids({ side: 'bride' })).toEqual(['gown']);
  expect(ids({ category: 'venue' })).toEqual(['band', 'hall', 'done']);
  expect(ids({ q: 'ADE' })).toEqual(['band']);
  expect(ids({ q: '0803 123' })).toEqual(['hall']);
  expect(ids({ show: 'overdue' })).toEqual(['band']);
  expect(ids({ show: 'to-buy' })).toEqual(['band', 'hall', 'done']);
  expect(ids({ sort: 'due' })).toEqual(['band', 'hall', 'gown', 'done']);
  expect(ids({ sort: 'cost' })[0]).toBe('hall');
  expect(ids({ sort: 'name' })).toEqual(['band', 'done', 'gown', 'hall']);
  const { counts, all } = filterExpenses(
    list,
    moneySearchSchema.parse({ show: 'paid', sort: 'nope' }),
    today,
  );
  expect({ ...counts, all }).toEqual({ 'to-pay': 3, overdue: 1, paid: 1, 'to-buy': 3, all: 4 });
});

describe('budgets', () => {
  const list = [
    expense({ id: 'hall', unitPriceKobo: 900 }),
    expense({ id: 'suit', side: 'groom', category: null, unitPriceKobo: 500, paid: [[200]] }),
  ];
  const budgets: Budgets = { total: 2000, side_groom: 400, category_venue: 1000 };
  const line = (scope: string) => budgetLines(list, budgets).find((row) => row.scope === scope);

  it('says what is left, and warns from 90% and when it is over', () => {
    expect(line('total')).toMatchObject({ plannedKobo: 1400, paidKobo: 200, leftKobo: 600 });
    expect(line('total')?.state).toBe('fine');
    expect(line('category_venue')).toMatchObject({ leftKobo: 100, state: 'close' });
    expect(line('side_groom')).toMatchObject({ leftKobo: -100, state: 'over' });
    expect(line('side_wedding')).toMatchObject({ budgetKobo: null, leftKobo: null, state: null });
  });

  it('is full at exactly its amount, not over', () => {
    const [whole] = budgetLines(list, { total: 1400 });
    expect(whole).toMatchObject({ leftKobo: 0, state: 'close' });
    expect(budgetLines([], { total: 0 })[0]?.state).toBe('fine');
    expect(budgetLines(list, { total: 0 })[0]?.state).toBe('over');
  });

  it('says what an expense leaves, without counting it twice when it is edited', () => {
    const plan = { side: 'wedding', category: 'venue', totalKobo: 300 } as const;
    expect(budgetsAfter(list, budgets, plan)).toEqual([
      { scope: 'total', label: 'The whole wedding', leftKobo: 300 },
      { scope: 'category_venue', label: 'Venue', leftKobo: -200 },
    ]);
    const own = budgetsAfter(list, budgets, { ...plan, side: 'groom', category: null });
    expect(own.map(({ scope, leftKobo }) => [scope, leftKobo])).toEqual([
      ['total', 300],
      ['side_groom', -400],
    ]);
    const edited = budgetsAfter(list, budgets, { ...plan, id: 'hall' });
    expect(edited.map(({ leftKobo }) => leftKobo)).toEqual([1200, 700]);
  });

  it('adds up the parts of the whole, and of the wedding', () => {
    expect(budgetSums({ total: 1000, side_groom: 600, side_bride: 700 })).toEqual([
      { kind: 'side', partsKobo: 1300, leftKobo: -300 },
      { kind: 'category', partsKobo: 0, leftKobo: null },
    ]);
    expect(budgetSums({ side_wedding: 100, category_food: 60, category_venue: 30 })).toEqual([
      { kind: 'side', partsKobo: 100, leftKobo: null },
      { kind: 'category', partsKobo: 90, leftKobo: 10 },
    ]);
  });

  it('has a name for each one', () => {
    expect(budgetLabel('category_photos')).toBe('Photos and video');
    expect(budgetLabel('side_bride')).toBe('Bride');
    expect(budgetLabel('nope')).toBe('A budget');
  });
});

it('puts payments and what is due in their months, with none left out', () => {
  const list = [
    expense({
      dueOn: '2027-02-10',
      paid: [
        [300, '2026-11-30'],
        [200, '2026-11-01'],
      ],
    }),
    expense({ dueOn: '2027-07-01', paid: [[1000, '2026-12-05']] }),
    expense(),
  ];
  expect(byMonth(list)).toEqual([
    { month: '2026-11', paidKobo: 500, dueKobo: 0 },
    { month: '2026-12', paidKobo: 1000, dueKobo: 0 },
    { month: '2027-01', paidKobo: 0, dueKobo: 0 },
    { month: '2027-02', paidKobo: 0, dueKobo: 500 },
  ]);
  expect(byMonth([])).toEqual([]);
});

it('splits what is due around the wedding', () => {
  const list = [
    expense({ dueOn: '2027-06-26' }),
    expense({ dueOn: '2027-06-27', unitPriceKobo: 20 }),
    expense({ unitPriceKobo: 3 }),
  ];
  expect(dueAround(list, '2027-06-26')).toEqual({
    beforeKobo: 1000,
    afterKobo: 20,
    undatedKobo: 3,
  });
  expect(dueNext(list).map(({ dueOn }) => dueOn)).toEqual(['2027-06-26', '2027-06-27']);
});

it('adds up who paid, and exports it all', () => {
  const list = [expense({ name: '=Hall', paid: [[100], [250]], phoneE164: '+2348031234567' })];
  expect(paidByPerson(list).map(({ label, paidKobo }) => [label, paidKobo])).toEqual([
    ['Groom', 100],
    ['Bride', 250],
  ]);
  const [, row] = expensesCsv(list).split('\r\n');
  expect(row).toBe(
    '\'=Hall,Wedding,Venue,,0803 123 4567,1,10,10,,3.5,6.5,,No,"Groom, Bride",,2027-01-01',
  );
});
