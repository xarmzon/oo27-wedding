import { z } from 'zod';
import { naira } from './aso-ebi.ts';
import {
  type ExpenseCategory,
  type ExpenseSide,
  expenseCategories,
  expenseSides,
} from './enums.ts';
import { type CardLink, type Expense, MOST_NAIRA, shortText, sum } from './expenses.ts';
import { numberText } from './numbers.ts';

const id = z.ulid();
export const MOST_LINES = 40;

export const adjustments = ['none', 'extra', 'discount'] as const;

const wholeNumber = (max: number) =>
  z
    .number('Enter a number')
    .int('Enter a whole number')
    .min(1, 'At least 1')
    .max(max, `No more than ${max.toLocaleString('en-GB')}`);

const lineSchema = z
  .object({
    /** Empty until it is saved. */
    id: z.literal('').or(id),
    name: shortText(80).min(1, 'Enter a name'),
    /** For each guest when `perGuest` is on. */
    qty: numberText(wholeNumber(100_000)),
    perGuest: z.boolean(),
    unitPrice: numberText(naira.min(0, 'Enter 0 or more')),
  })
  .refine(({ qty, unitPrice }) => qty * unitPrice <= MOST_NAIRA, {
    path: ['unitPrice'],
    error: 'The total is too much',
  });

export const calculationFormSchema = z
  .object({
    name: shortText(80).min(1, 'Enter a name'),
    side: z.enum(expenseSides, 'Choose one'),
    /** Only for the wedding’s own costs, as with an expense. */
    category: z.literal('').or(z.enum(expenseCategories)),
    /** Empty follows the sign-ups. */
    guests: numberText(wholeNumber(10_000).nullable()),
    lines: z.array(lineSchema).min(1, 'Add at least one item').max(MOST_LINES),
    adjust: z.enum(adjustments),
    percent: numberText(
      z
        .number('Enter a number')
        .positive('Enter more than 0')
        .max(100, 'No more than 100')
        .nullable(),
    ),
    note: shortText(500),
  })
  .refine(({ side, category }) => side !== 'wedding' || category !== '', {
    path: ['category'],
    error: 'Choose a category',
  })
  .refine(({ adjust, percent }) => adjust === 'none' || percent !== null, {
    path: ['percent'],
    error: 'Enter a number',
  });
export type CalculationForm = z.input<typeof calculationFormSchema>;
export type CalculationValues = z.output<typeof calculationFormSchema>;

export const saveCalculationSchema = z.object({
  id: id.optional(),
  /** The card a new calculation is added from. */
  taskId: id.optional(),
  form: calculationFormSchema,
});
export const calculationIdSchema = id;
/** Without `lineIds`, the whole calculation becomes one expense. */
export const addToExpensesSchema = z.object({
  id,
  lineIds: z.array(id).min(1).max(MOST_LINES).optional(),
});

export type CalculationLine = {
  id: string;
  name: string;
  qty: number;
  perGuest: boolean;
  unitPriceKobo: number;
};

export type Calculation = {
  id: string;
  name: string;
  side: ExpenseSide;
  category: ExpenseCategory | null;
  /** Null follows the sign-ups. */
  guests: number | null;
  lines: readonly CalculationLine[];
  /** In hundredths of a percent: 750 is 7.5% extra, and -1000 a 10% discount. */
  adjustBps: number;
  note: string | null;
  card: CardLink | null;
};

type Sum = Pick<Calculation, 'guests' | 'lines' | 'adjustBps'>;

/** `coming` is the number of people who signed up. */
export function calculate({ guests, lines, adjustBps }: Sum, coming: number) {
  const people = guests ?? coming;
  const adjusted = (kobo: number) => Math.round((kobo * (10_000 + adjustBps)) / 10_000);
  const rows = lines.map((line) => {
    const totalQty = line.perGuest ? line.qty * people : line.qty;
    return { ...line, totalQty, totalKobo: totalQty * line.unitPriceKobo };
  });
  const itemsKobo = sum(rows, ({ totalKobo }) => totalKobo);
  const totalKobo = adjusted(itemsKobo);
  const isByGuest = lines.some(({ perGuest }) => perGuest);
  return {
    guests: people,
    isByGuest,
    lines: rows,
    itemsKobo,
    adjustKobo: totalKobo - itemsKobo,
    totalKobo,
    eachKobo: isByGuest && people > 0 ? Math.round(totalKobo / people) : null,
  };
}

type Link = Pick<Expense, 'calculationId' | 'calculationLineId'>;

/** What of a calculation is already in the expenses, so nothing is added twice. */
export function addedFrom(calculationId: string, expenses: readonly Link[]) {
  const links = expenses.filter((expense) => expense.calculationId === calculationId);
  return {
    isWhole: links.some(({ calculationLineId }) => calculationLineId === null),
    lineIds: links.flatMap(({ calculationLineId }) => calculationLineId ?? []),
  };
}

/** The expenses a calculation still can become. The extra or discount goes into each price. */
export function expensesFrom(
  calculation: Omit<Calculation, 'card'>,
  coming: number,
  expenses: readonly Link[],
  lineIds?: readonly string[],
): Pick<Expense, 'name' | 'qty' | 'unitPriceKobo' | 'calculationLineId'>[] {
  const { lines, totalKobo } = calculate(calculation, coming);
  const added = addedFrom(calculation.id, expenses);
  if (added.isWhole) return [];
  if (!lineIds) {
    if (added.lineIds.length > 0 || totalKobo === 0) return [];
    return [{ name: calculation.name, qty: 1, unitPriceKobo: totalKobo, calculationLineId: null }];
  }
  return lines.flatMap(({ id, name, totalQty, unitPriceKobo }) => {
    const price = Math.round((unitPriceKobo * (10_000 + calculation.adjustBps)) / 10_000);
    if (!lineIds.includes(id) || added.lineIds.includes(id) || totalQty * price === 0) return [];
    return [{ name, qty: totalQty, unitPriceKobo: price, calculationLineId: id }];
  });
}

/** Two options beside each other. Items with the same name share a row. */
export function compareCalculations(a: Calculation, b: Calculation, coming: number) {
  const [first, second] = [calculate(a, coming), calculate(b, coming)];
  const key = (name: string) => name.trim().toLowerCase();
  const names = new Map(
    [...first.lines, ...second.lines].toReversed().map(({ name }) => [key(name), name]),
  );
  const order = [...new Set([...first.lines, ...second.lines].map(({ name }) => key(name)))];
  const costOf = ({ lines }: typeof first, name: string) => {
    const same = lines.filter((line) => key(line.name) === name);
    return same.length > 0 ? sum(same, ({ totalKobo }) => totalKobo) : null;
  };
  return {
    rows: order.map((name) => ({
      name: names.get(name) ?? name,
      kobo: [costOf(first, name), costOf(second, name)] as const,
    })),
    sums: [first, second] as const,
    /** How much more the second one costs. */
    moreKobo: second.totalKobo - first.totalKobo,
  };
}
