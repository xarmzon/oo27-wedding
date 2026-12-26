import { z } from 'zod';
import { naira, toKobo } from './aso-ebi.ts';
import { phoneCell, toCsv } from './csv.ts';
import {
  type ExpenseCategory,
  type ExpenseSide,
  expenseCategories,
  expenseSides,
  type Payer,
  payers,
} from './enums.ts';
import { numberText } from './numbers.ts';
import { normalisePhone } from './phone.ts';
import { toIsoDay } from './time.ts';

export const moneyTabs = ['overview', 'expenses', 'budgets'] as const;
export const EXPENSES_PER_PAGE = 50;

export const sideLabels: Record<ExpenseSide, string> = {
  groom: 'Groom',
  bride: 'Bride',
  wedding: 'Wedding',
};

export const categoryLabels: Record<ExpenseCategory, string> = {
  venue: 'Venue',
  food: 'Food',
  drinks: 'Drinks',
  decoration: 'Decoration',
  rings: 'Rings',
  photos: 'Photos and video',
  music: 'Music and MC',
  traditional: 'Traditional rites',
  church: 'Church',
  court: 'Court and legal',
  invitations: 'Invitations and printing',
  souvenirs: 'Souvenirs',
  transport: 'Transport',
  stay: 'Places to stay',
  honeymoon: 'Honeymoon',
  other: 'Other',
};

export const payerLabels: Record<Payer, string> = {
  groom: 'Groom',
  bride: 'Bride',
  both: 'Both of you',
  groom_family: 'Groom’s family',
  bride_family: 'Bride’s family',
  someone_else: 'Someone else',
};

export const optionsOf = <Value extends string>(labels: Record<Value, string>) =>
  (Object.entries(labels) as [Value, string][]).map(([value, label]) => ({ value, label }));

export const expenseShows = ['to-pay', 'overdue', 'paid', 'to-buy'] as const;
export type ExpenseShow = (typeof expenseShows)[number];
export const expenseSorts = ['newest', 'due', 'cost', 'owed', 'name'] as const;

const id = z.ulid();

export const moneySearchSchema = z.object({
  tab: z.enum(moneyTabs).catch('overview'),
  q: z.coerce.string().trim().max(80).optional().catch(undefined),
  side: z.enum(expenseSides).optional().catch(undefined),
  category: z.enum(expenseCategories).optional().catch(undefined),
  show: z.enum(expenseShows).optional().catch(undefined),
  sort: z.enum(expenseSorts).catch('newest'),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type MoneySearch = z.output<typeof moneySearchSchema>;
export type ExpenseFilter = Omit<MoneySearch, 'tab' | 'page'>;

export const shortText = (max: number) =>
  z.string().trim().max(max, `Use ${max} characters or fewer`);
const isNearTheWedding = (day: string) => day >= '2025-01-01' && day <= '2029-12-31';

/** ₦1 billion. Sums of these stay exact. */
export const MOST_NAIRA = 1_000_000_000;

export const expenseFormSchema = z
  .object({
    name: shortText(80).min(1, 'Enter a name'),
    side: z.enum(expenseSides, 'Choose one'),
    /** Only for the wedding’s own expenses. */
    category: z.literal('').or(z.enum(expenseCategories)),
    qty: numberText(
      z
        .number('Enter a number')
        .int('Enter a whole number')
        .min(1, 'At least 1')
        .max(100_000, 'No more than 100,000'),
    ),
    unitPrice: numberText(naira.positive('Enter more than ₦0')),
    dueOn: z.literal('').or(z.iso.date('Choose a date').refine(isNearTheWedding, 'Check the year')),
    vendor: shortText(80),
    vendorPhone: z
      .string()
      .trim()
      .refine((value) => value === '' || normalisePhone(value) !== null, 'Enter a full number'),
    bought: z.boolean(),
    note: shortText(500),
  })
  .refine(({ side, category }) => side !== 'wedding' || category !== '', {
    path: ['category'],
    error: 'Choose a category',
  })
  .refine(({ qty, unitPrice }) => qty * unitPrice <= MOST_NAIRA, {
    path: ['unitPrice'],
    error: 'The total is too much',
  });
export type ExpenseForm = z.input<typeof expenseFormSchema>;
export type ExpenseValues = z.output<typeof expenseFormSchema>;

export const expensePaymentFormSchema = z.object({
  amount: numberText(naira.positive('Enter more than ₦0')),
  paidOn: z.iso
    .date('Choose a date')
    .refine(isNearTheWedding, 'Check the year')
    .refine((day) => day <= toIsoDay(new Date()), 'This is in the future'),
  paidBy: z.enum(payers, 'Choose who paid'),
  reference: shortText(80),
});
export type ExpensePaymentForm = z.input<typeof expensePaymentFormSchema>;
export type ExpensePaymentValues = z.output<typeof expensePaymentFormSchema>;

const budgetScopes = [
  'total',
  ...expenseSides.map((side) => `side_${side}` as const),
  ...expenseCategories.map((category) => `category_${category}` as const),
] as const;
export type BudgetScope = (typeof budgetScopes)[number];

export function budgetLabel(scope: string): string {
  if (scope === 'total') return 'The whole wedding';
  const [kind, name = ''] = scope.split(/_(.*)/);
  const labels: Record<string, string> = kind === 'side' ? sideLabels : categoryLabels;
  return labels[name] ?? 'A budget';
}

const budgetText = numberText(
  naira.min(0, 'Enter 0 or more').max(MOST_NAIRA, 'That’s too much').nullable(),
);

/** Empty means there is no budget. */
export const budgetFormSchema = z.object(
  Object.fromEntries(budgetScopes.map((scope) => [scope, budgetText])) as Record<
    BudgetScope,
    typeof budgetText
  >,
);
export type BudgetForm = z.input<typeof budgetFormSchema>;
/** A budget that is left out stays as it is. */
export const saveBudgetsSchema = budgetFormSchema.partial();
export type BudgetValues = z.output<typeof saveBudgetsSchema>;

export const saveExpenseSchema = z.object({
  id: id.optional(),
  /** The card a new expense is added from. */
  taskId: id.optional(),
  form: expenseFormSchema,
});
export const setBoughtSchema = z.object({ id, bought: z.boolean() });
export const expenseIdSchema = id;
export const savePaymentSchema = z.object({
  expenseId: id,
  id: id.optional(),
  form: expensePaymentFormSchema,
});
export const paymentIdSchema = id;

export type ExpensePayment = {
  id: string;
  amountKobo: number;
  paidOn: string;
  paidBy: Payer;
  reference: string | null;
};

/** The card on the board that something belongs to. */
export type CardLink = { id: string; title: string };

type SavedExpense = {
  id: string;
  name: string;
  side: ExpenseSide;
  category: ExpenseCategory | null;
  vendor: string | null;
  phoneE164: string | null;
  qty: number;
  unitPriceKobo: number;
  dueOn: string | null;
  bought: boolean;
  note: string | null;
  createdAt: string;
  /** What the calculation it came from said it would cost. */
  estimateKobo: number | null;
  calculationId: string | null;
  /** Null when the whole calculation became this one expense. */
  calculationLineId: string | null;
  card: CardLink | null;
};

export type Expense = SavedExpense & {
  payments: ExpensePayment[];
  totalKobo: number;
  paidKobo: number;
  owedKobo: number;
  /** What it takes from a budget: the price, or what was paid when that is more. */
  plannedKobo: number;
};
export type Budgets = Partial<Record<BudgetScope, number>>;

export const sum = <Item>(items: readonly Item[], amount: (item: Item) => number) =>
  items.reduce((all, item) => all + amount(item), 0);

export function withTotals(expense: SavedExpense, payments: ExpensePayment[]): Expense {
  const totalKobo = expense.qty * expense.unitPriceKobo;
  const paidKobo = sum(payments, ({ amountKobo }) => amountKobo);
  const plannedKobo = Math.max(totalKobo, paidKobo);
  return {
    ...expense,
    payments,
    totalKobo,
    paidKobo,
    owedKobo: plannedKobo - paidKobo,
    plannedKobo,
  };
}

export type ExpenseStatus = 'unpaid' | 'part' | 'overdue' | 'paid';

/** Days are `2027-03-31`, so they compare as text. */
export function expenseStatus(
  { owedKobo, paidKobo, dueOn }: Expense,
  today: string,
): ExpenseStatus {
  if (owedKobo === 0) return 'paid';
  if (dueOn && dueOn < today) return 'overdue';
  return paidKobo > 0 ? 'part' : 'unpaid';
}

const shows: Record<ExpenseShow, (expense: Expense, today: string) => boolean> = {
  'to-pay': ({ owedKobo }) => owedKobo > 0,
  overdue: (expense, today) => expenseStatus(expense, today) === 'overdue',
  paid: ({ owedKobo }) => owedKobo === 0,
  'to-buy': ({ bought }) => !bought,
};

const NO_DAY = '9999';
const sorts: Record<(typeof expenseSorts)[number], (a: Expense, b: Expense) => number> = {
  newest: () => 0,
  due: (a, b) =>
    Number(a.owedKobo === 0) - Number(b.owedKobo === 0) ||
    (a.dueOn ?? NO_DAY).localeCompare(b.dueOn ?? NO_DAY),
  cost: (a, b) => b.plannedKobo - a.plannedKobo,
  owed: (a, b) => b.owedKobo - a.owedKobo,
  name: (a, b) => a.name.localeCompare(b.name, 'en-GB'),
};

/** `expenses` are newest first. The counts are for the buttons, so they skip the chosen one. */
export function filterExpenses(expenses: Expense[], filter: ExpenseFilter, today: string) {
  const text = filter.q?.toLowerCase();
  const digits = filter.q?.replace(/\D/g, '').replace(/^0/, '') ?? '';
  const matches = expenses.filter(
    (expense) =>
      (!filter.side || expense.side === filter.side) &&
      (!filter.category || expense.category === filter.category) &&
      (!text ||
        [expense.name, expense.vendor, expense.note].some((value) =>
          value?.toLowerCase().includes(text),
        ) ||
        (digits.length >= 3 && Boolean(expense.phoneE164?.includes(digits)))),
  );
  const counts = Object.fromEntries(
    expenseShows.map((show) => [show, matches.filter((row) => shows[show](row, today)).length]),
  ) as Record<ExpenseShow, number>;
  const { show } = filter;
  const rows = (show ? matches.filter((row) => shows[show](row, today)) : matches).toSorted(
    sorts[filter.sort],
  );
  return { rows, counts, all: matches.length };
}

export const totalsOf = (expenses: readonly Expense[]) => ({
  plannedKobo: sum(expenses, ({ plannedKobo }) => plannedKobo),
  paidKobo: sum(expenses, ({ paidKobo }) => paidKobo),
  owedKobo: sum(expenses, ({ owedKobo }) => owedKobo),
});

const inScope = (scope: BudgetScope, { side, category }: Pick<Expense, 'side' | 'category'>) =>
  scope === 'total' || scope === `side_${side}` || scope === `category_${category}`;

export type BudgetState = 'fine' | 'close' | 'over';

function stateOf(budgetKobo: number, plannedKobo: number): BudgetState {
  if (plannedKobo > budgetKobo) return 'over';
  return plannedKobo > 0 && plannedKobo >= budgetKobo * 0.9 ? 'close' : 'fine';
}

/** One line for each budget there can be, also those with nothing set or spent yet. */
export function budgetLines(expenses: Expense[], budgets: Budgets) {
  return budgetScopes.map((scope) => {
    const totals = totalsOf(expenses.filter((expense) => inScope(scope, expense)));
    const budgetKobo = budgets[scope] ?? null;
    return {
      scope,
      kind: scope.split('_')[0] as 'total' | 'side' | 'category',
      label: budgetLabel(scope),
      ...totals,
      budgetKobo,
      leftKobo: budgetKobo === null ? null : budgetKobo - totals.plannedKobo,
      state: budgetKobo === null ? null : stateOf(budgetKobo, totals.plannedKobo),
    };
  });
}
export type BudgetLine = ReturnType<typeof budgetLines>[number];

/** What the parts add up to, against the budget they are parts of. The categories are parts of “Wedding”. */
export function budgetSums(budgets: Budgets) {
  const wholes = { side: 'total', category: 'side_wedding' } as const;
  return (['side', 'category'] as const).map((kind) => {
    const partsKobo = sum(
      budgetScopes.filter((scope) => scope.startsWith(kind)),
      (scope) => budgets[scope] ?? 0,
    );
    const wholeKobo = budgets[wholes[kind]];
    return { kind, partsKobo, leftKobo: wholeKobo === undefined ? null : wholeKobo - partsKobo };
  });
}

type Plan = Pick<Expense, 'side' | 'category' | 'totalKobo'> & { id?: string };

/** What an expense would leave in each budget it counts towards, before it is saved. */
export function budgetsAfter(expenses: Expense[], budgets: Budgets, plan: Plan) {
  const others = expenses.filter(({ id }) => id !== plan.id);
  const paidKobo = expenses.find(({ id }) => id === plan.id)?.paidKobo ?? 0;
  const plannedKobo = Math.max(plan.totalKobo, paidKobo);
  return budgetLines(others, budgets).flatMap(({ scope, label, leftKobo }) =>
    leftKobo !== null && inScope(scope, plan)
      ? [{ scope, label, leftKobo: leftKobo - plannedKobo }]
      : [],
  );
}

export function paidByPerson(expenses: Expense[]) {
  const payments = expenses.flatMap((expense) => expense.payments);
  return payers
    .map((payer) => ({
      payer,
      label: payerLabels[payer],
      paidKobo: sum(
        payments.filter(({ paidBy }) => paidBy === payer),
        ({ amountKobo }) => amountKobo,
      ),
    }))
    .filter(({ paidKobo }) => paidKobo > 0);
}

const nextMonth = (month: string) => {
  const [year = 0, m = 0] = month.split('-').map(Number);
  return m === 12 ? `${year + 1}-01` : `${year}-${String(m + 1).padStart(2, '0')}`;
};

/** What was paid in each month and what still falls due in it, with no month left out. */
export function byMonth(expenses: Expense[]) {
  const months = new Map<string, { paidKobo: number; dueKobo: number }>();
  const add = (day: string, key: 'paidKobo' | 'dueKobo', amount: number) => {
    const month = day.slice(0, 7);
    const row = months.get(month) ?? { paidKobo: 0, dueKobo: 0 };
    months.set(month, { ...row, [key]: row[key] + amount });
  };
  for (const { payments, dueOn, owedKobo } of expenses) {
    for (const { paidOn, amountKobo } of payments) add(paidOn, 'paidKobo', amountKobo);
    if (dueOn && owedKobo > 0) add(dueOn, 'dueKobo', owedKobo);
  }
  const [first, ...rest] = [...months.keys()].sort();
  if (!first) return [];
  const last = rest.at(-1) ?? first;
  const rows = [];
  for (let month = first; month <= last; month = nextMonth(month)) {
    rows.push({ month, paidKobo: 0, dueKobo: 0, ...months.get(month) });
  }
  return rows;
}

/** Still to pay: by the wedding day, after it, and without a date. */
export function dueAround(expenses: Expense[], weddingDay: string | null) {
  const owed = (matches: (dueOn: string | null) => boolean) =>
    sum(
      expenses.filter(({ dueOn }) => matches(dueOn)),
      ({ owedKobo }) => owedKobo,
    );
  const isAfter = (dueOn: string) => weddingDay !== null && dueOn > weddingDay;
  return {
    beforeKobo: owed((dueOn) => dueOn !== null && !isAfter(dueOn)),
    afterKobo: owed((dueOn) => dueOn !== null && isAfter(dueOn)),
    undatedKobo: owed((dueOn) => dueOn === null),
  };
}

export const dueNext = (expenses: Expense[]) =>
  expenses
    .filter(({ owedKobo, dueOn }) => owedKobo > 0 && dueOn)
    .toSorted((a, b) => (a.dueOn ?? '').localeCompare(b.dueOn ?? ''));

export const expensesCsv = (expenses: Expense[]) =>
  toCsv(
    [
      'Name',
      'Whose it is',
      'Category',
      'Vendor',
      'Phone',
      'Quantity',
      'Price each (₦)',
      'Total (₦)',
      'Estimate (₦)',
      'Paid (₦)',
      'Left to pay (₦)',
      'Due',
      'Bought',
      'Paid by',
      'Note',
      'Added',
    ],
    expenses.map((expense) => [
      expense.name,
      sideLabels[expense.side],
      expense.category && categoryLabels[expense.category],
      expense.vendor,
      expense.phoneE164 && phoneCell(expense.phoneE164),
      expense.qty,
      expense.unitPriceKobo / 100,
      expense.totalKobo / 100,
      expense.estimateKobo === null ? null : expense.estimateKobo / 100,
      expense.paidKobo / 100,
      expense.owedKobo / 100,
      expense.dueOn,
      expense.bought ? 'Yes' : 'No',
      paidByPerson([expense])
        .map(({ label }) => label)
        .join(', '),
      expense.note,
      toIsoDay(new Date(expense.createdAt)),
    ]),
  );

export const expenseTotalKobo = (qty: number | null, unitPrice: number | null) =>
  Math.round((qty ?? 0) * toKobo(unitPrice ?? 0));
