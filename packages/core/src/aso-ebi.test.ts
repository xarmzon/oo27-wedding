import { describe, expect, it } from 'vitest';
import {
  asoSearchSchema,
  canMoveTo,
  defaultPaymentMessage,
  fillPaymentMessage,
  owedKobo,
  packageFormSchema,
  paymentFormSchema,
  settleStatus,
  toKobo,
} from './aso-ebi.ts';

const paid = { totalKobo: 900, amountPaidKobo: 900 };
const partPaid = { totalKobo: 900, amountPaidKobo: 500 };

it.each([
  [45_000, 4_500_000],
  [0.29, 29],
  [1.15, 115],
  [1234.56, 123_456],
])('turns ₦%s into %s kobo', (naira, kobo) => {
  expect(toKobo(naira)).toBe(kobo);
});

it('never owes less than nothing', () => {
  expect(owedKobo(partPaid)).toBe(400);
  expect(owedKobo({ totalKobo: 900, amountPaidKobo: 1000 })).toBe(0);
});

it.each([
  ['reserved', paid, 'paid'],
  ['reserved', partPaid, 'reserved'],
  ['paid', partPaid, 'reserved'],
  ['ready', partPaid, 'ready'],
  ['cancelled', paid, 'cancelled'],
] as const)('settles %s with %o as %s', (status, money, expected) => {
  expect(settleStatus(status, money)).toBe(expected);
});

it('only lets a fully paid order move on', () => {
  expect(canMoveTo('ready', partPaid)).toBe(false);
  expect(canMoveTo('ready', paid)).toBe(true);
  expect(canMoveTo('cancelled', partPaid)).toBe(true);
});

describe('forms', () => {
  const payment = { amount: '500', reference: '', date: '2027-01-02' };
  it.each(['0', '-5', '1.005', '', 'ten', '1,000,000,000'])(
    'refuses a payment of "%s"',
    (amount) => {
      expect(paymentFormSchema.safeParse({ ...payment, amount }).success).toBe(false);
    },
  );
  it('accepts kobo', () => {
    expect(paymentFormSchema.safeParse({ ...payment, amount: '1,000.15' }).data?.amount).toBe(
      1000.15,
    );
  });

  const lace = {
    name: 'Lace',
    description: 'Gold lace',
    price: '45,000',
    swatches: ['#D8BE93'],
    yardsPerUnit: '',
    stockLimit: '',
    active: true,
  };
  it.each([
    [{}, true],
    [{ swatches: [] }, true],
    [{ swatches: ['gold'] }, false],
    [{ swatches: ['#D8BE93', '#D8BE93', '#D8BE93'] }, false],
    [{ yardsPerUnit: '0' }, false],
  ])('checks a package with %o', (change, valid) => {
    expect(packageFormSchema.safeParse({ ...lace, ...change }).success).toBe(valid);
  });
});

it('ignores filters that make no sense', () => {
  expect(asoSearchSchema.parse({ tab: 'x', status: 'x', package: 'x', page: -1 })).toEqual({
    tab: 'orders',
    page: 1,
  });
});

describe('fillPaymentMessage', () => {
  const details = {
    name: 'Ada {total}',
    package: 'Lace',
    qty: 2,
    totalKobo: 9_000_000,
    amountPaidKobo: 4_000_000,
    deadline: '31 Mar 2027',
    bank: 'GT Bank',
  };
  it('fills every token in the default message', () => {
    const message = fillPaymentMessage(defaultPaymentMessage, { ...details, name: 'Ada' });
    expect(message).toContain('2 × Lace');
    expect(message).toMatch(/90,000.*50,000/);
    expect(message).not.toMatch(/[{}]/);
  });
  it('leaves unknown tokens and guest text alone', () => {
    expect(fillPaymentMessage('{name} {nope}', details)).toBe('Ada {total} {nope}');
  });
});
