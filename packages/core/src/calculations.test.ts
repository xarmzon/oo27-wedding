import { describe, expect, it } from 'vitest';
import {
  addedFrom,
  type Calculation,
  type CalculationForm,
  calculate,
  calculationFormSchema,
  compareCalculations,
  expensesFrom,
} from './calculations.ts';

const line = (id: string, name: string, qty: number, naira: number, perGuest = false) => ({
  id,
  name,
  qty,
  perGuest,
  unitPriceKobo: naira * 100,
});
const food: Calculation = {
  id: 'food',
  name: 'Food',
  side: 'wedding',
  category: 'food',
  guests: 300,
  lines: [line('rice', 'Rice', 1, 4_000, true), line('cooks', 'Cooks', 5, 20_000)],
  adjustBps: 0,
  note: null,
  card: null,
};
const link = (calculationLineId: string | null, calculationId = 'food') => ({
  calculationId,
  calculationLineId,
});

describe('calculate', () => {
  it('multiplies what is for each guest by the guests', () => {
    const { lines, totalKobo, eachKobo } = calculate(food, 12);
    expect(lines.map(({ totalQty, totalKobo }) => [totalQty, totalKobo])).toEqual([
      [300, 120_000_000],
      [5, 10_000_000],
    ]);
    expect(totalKobo).toBe(130_000_000);
    expect(eachKobo).toBe(433_333);
  });

  it('follows the sign-ups when no number was typed', () => {
    expect(calculate({ ...food, guests: null }, 12).totalKobo).toBe(14_800_000);
    expect(calculate({ ...food, guests: null }, 0)).toMatchObject({
      totalKobo: 10_000_000,
      eachKobo: null,
    });
  });

  it('adds an extra and takes off a discount, to the kobo', () => {
    expect(calculate({ ...food, adjustBps: 750 }, 0)).toMatchObject({
      itemsKobo: 130_000_000,
      adjustKobo: 9_750_000,
      totalKobo: 139_750_000,
    });
    expect(calculate({ ...food, adjustBps: -1_000 }, 0).totalKobo).toBe(117_000_000);
  });

  it('has no price for each guest when nothing depends on them', () => {
    expect(calculate({ ...food, lines: food.lines.slice(1) }, 12).eachKobo).toBeNull();
  });
});

describe('expensesFrom', () => {
  it('makes one expense of the whole, or one of each line', () => {
    expect(expensesFrom(food, 0, [])).toEqual([
      { name: 'Food', qty: 1, unitPriceKobo: 130_000_000, calculationLineId: null },
    ]);
    expect(expensesFrom(food, 0, [], ['rice', 'cooks'])).toEqual([
      { name: 'Rice', qty: 300, unitPriceKobo: 400_000, calculationLineId: 'rice' },
      { name: 'Cooks', qty: 5, unitPriceKobo: 2_000_000, calculationLineId: 'cooks' },
    ]);
  });

  it('puts the discount in each price', () => {
    const [rice] = expensesFrom({ ...food, adjustBps: -1_000 }, 0, [], ['rice']);
    expect(rice?.unitPriceKobo).toBe(360_000);
  });

  it('adds nothing twice', () => {
    expect(expensesFrom(food, 0, [link('rice')], ['rice', 'cooks'])).toHaveLength(1);
    expect(expensesFrom(food, 0, [link('rice')])).toEqual([]);
    expect(expensesFrom(food, 0, [link(null)], ['rice'])).toEqual([]);
    expect(expensesFrom(food, 0, [link(null, 'other')])).toHaveLength(1);
    expect(addedFrom('food', [link('rice'), link(null, 'other')])).toEqual({
      isWhole: false,
      lineIds: ['rice'],
    });
  });

  it('leaves out what costs nothing yet', () => {
    expect(expensesFrom({ ...food, guests: null }, 0, [], ['rice'])).toEqual([]);
  });
});

it('compares two options item by item', () => {
  const other = {
    ...food,
    guests: 200,
    lines: [line('a', ' rice', 1, 4_000, true), line('b', 'Drinks', 2, 500, true)],
  };
  const { rows, moreKobo } = compareCalculations(food, other, 0);
  expect(rows).toEqual([
    { name: 'Rice', kobo: [120_000_000, 80_000_000] },
    { name: 'Cooks', kobo: [10_000_000, null] },
    { name: 'Drinks', kobo: [null, 20_000_000] },
  ]);
  expect(moreKobo).toBe(-30_000_000);
});

describe('calculationFormSchema', () => {
  const form: CalculationForm = {
    name: ' Food ',
    side: 'wedding',
    category: 'food',
    guests: '1,000',
    lines: [{ id: '', name: 'Rice', qty: '1', perGuest: true, unitPrice: '4,000.50' }],
    adjust: 'discount',
    percent: '7.5',
    note: '',
  };
  const problems = (values: Partial<CalculationForm>) =>
    calculationFormSchema
      .safeParse({ ...form, ...values })
      .error?.issues.map(({ path, message }) => [path.join('.'), message]) ?? [];

  it('reads the text in the boxes as numbers', () => {
    expect(calculationFormSchema.parse(form)).toMatchObject({
      name: 'Food',
      guests: 1_000,
      percent: 7.5,
      lines: [{ qty: 1, unitPrice: 4_000.5 }],
    });
    expect(calculationFormSchema.parse({ ...form, guests: '' }).guests).toBeNull();
  });

  it('says what is missing, and where', () => {
    expect(problems({ lines: [] })).toEqual([['lines', 'Add at least one item']]);
    expect(problems({ lines: [{ ...form.lines[0], name: '' } as never] })).toEqual([
      ['lines.0.name', 'Enter a name'],
    ]);
    expect(problems({ category: '' })).toEqual([['category', 'Choose a category']]);
    expect(problems({ side: 'groom', category: '' })).toEqual([]);
    expect(problems({ percent: '' })).toEqual([['percent', 'Enter a number']]);
    expect(problems({ adjust: 'none', percent: '' })).toEqual([]);
    expect(problems({ percent: '101' })).toEqual([['percent', 'No more than 100']]);
  });
});
