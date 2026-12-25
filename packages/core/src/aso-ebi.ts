import { z } from 'zod';
import { type OrderStatus, orderStatuses } from './enums.ts';
import { formatNaira } from './money.ts';
import { numberText } from './numbers.ts';
import { normalisePhone } from './phone.ts';

export const asoTabs = ['orders', 'packages', 'summary'] as const;
export const ORDERS_PER_PAGE = 50;

const id = z.ulid();

export const orderSearchSchema = z.object({
  q: z.coerce.string().trim().max(80).optional().catch(undefined),
  status: z.enum(orderStatuses).optional().catch(undefined),
  package: id.optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type OrderSearch = z.output<typeof orderSearchSchema>;

export const asoSearchSchema = orderSearchSchema.extend({
  tab: z.enum(asoTabs).catch('orders'),
});
export type AsoSearch = z.output<typeof asoSearchSchema>;

const wholeNumber = (max: number) =>
  z
    .number('Enter a number')
    .int('Enter a whole number')
    .min(1, 'At least 1')
    .max(max, `No more than ${max}`);

export const naira = z
  .number('Enter an amount')
  .max(100_000_000, 'That’s too much')
  .refine((amount) => Number.isInteger(toKobo(amount)), 'Use no more than 2 decimal places');

/** Rounds away floating point noise only, so ₦0.005 stays a fraction and is refused. */
export const toKobo = (amount: number) => Number((amount * 100).toFixed(4));

export const orderFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(80, 'Use 80 characters or fewer'),
  phone: z
    .string()
    .trim()
    .refine((value) => normalisePhone(value) !== null, 'Enter a full number'),
  qty: numberText(wholeNumber(100)),
  amountPaid: numberText(naira.min(0, 'Enter 0 or more')),
  adminNote: z.string().trim().max(500, 'Use 500 characters or fewer'),
});
export type OrderForm = z.input<typeof orderFormSchema>;
export type OrderValues = z.output<typeof orderFormSchema>;

export const paymentFormSchema = z.object({
  amount: numberText(naira.positive('Enter more than ₦0')),
  reference: z.string().trim().max(80, 'Use 80 characters or fewer'),
  date: z.iso.date('Choose a date'),
});
export type PaymentForm = z.input<typeof paymentFormSchema>;
export type PaymentValues = z.output<typeof paymentFormSchema>;

export const packageFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(80, 'Use 80 characters or fewer'),
  description: z
    .string()
    .trim()
    .min(1, 'Enter a description')
    .max(200, 'Use 200 characters or fewer'),
  price: numberText(naira.positive('Enter more than ₦0')),
  swatches: z
    .array(z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a colour like #D8BE93'))
    .max(2, 'No more than 2 colours'),
  yardsPerUnit: numberText(wholeNumber(100).nullable()),
  stockLimit: numberText(wholeNumber(10_000).nullable()),
  active: z.boolean(),
});
export type PackageForm = z.input<typeof packageFormSchema>;
export type PackageValues = z.output<typeof packageFormSchema>;

export const orderIdSchema = id;
export const packageIdSchema = id;
export const updateOrderSchema = z.object({ id, form: orderFormSchema });
export const recordPaymentSchema = z.object({ id, form: paymentFormSchema });
export const setOrderStatusSchema = z.object({ id, status: z.enum(orderStatuses) });
export const savePackageSchema = z.object({ id: id.optional(), form: packageFormSchema });
export const reorderPackagesSchema = z.object({ ids: z.array(id).min(1).max(50) });

type Money = { totalKobo: number; amountPaidKobo: number };

export const owedKobo = ({ totalKobo, amountPaidKobo }: Money) =>
  Math.max(0, totalKobo - amountPaidKobo);

/** Moves an order between reserved and paid as its money changes. Later steps stay as they are. */
export function settleStatus(status: OrderStatus, money: Money): OrderStatus {
  if (status !== 'reserved' && status !== 'paid') return status;
  return owedKobo(money) === 0 ? 'paid' : 'reserved';
}

export const canMoveTo = (status: OrderStatus, money: Money) =>
  status === 'reserved' || status === 'cancelled' || owedKobo(money) === 0;

export const defaultPaymentMessage =
  'Hello {name}, thank you for choosing our aso-ebi: {qty} × {package}. The total is {total}, with {balance} left to pay by {deadline}. Please pay into {bank}, then send us the receipt here. Thank you!';

export const messageTokens = [
  'name',
  'package',
  'qty',
  'total',
  'balance',
  'deadline',
  'bank',
] as const;

type MessageDetails = Money & {
  name: string;
  package: string;
  qty: number;
  deadline: string;
  bank: string;
};

export function fillPaymentMessage(template: string, details: MessageDetails): string {
  const values: Record<(typeof messageTokens)[number], string> = {
    name: details.name,
    package: details.package,
    qty: String(details.qty),
    total: formatNaira(details.totalKobo),
    balance: formatNaira(owedKobo(details)),
    deadline: details.deadline,
    bank: details.bank,
  };
  return template.replace(/\{(\w+)\}/g, (token, key: keyof typeof values) => values[key] ?? token);
}
