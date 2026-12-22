import { z } from 'zod';

/** Keeps digits (and a decimal point when allowed) and adds commas, as someone types. */
export function formatNumberInput(text: string, decimals = 0): string {
  const [whole = '', ...rest] = text.replace(/[^\d.]/g, '').split('.');
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, ',');
  if (decimals === 0 || rest.length === 0) return grouped;
  return `${grouped || '0'}.${rest.join('').slice(0, decimals)}`;
}

export function parseNumber(text: string): number | null {
  const plain = text.replaceAll(',', '').trim();
  return plain === '' ? null : Number(plain);
}

/** A number box holds text like “45,000”. This checks it as a number and passes the number on. */
export const numberText = <Schema extends z.ZodType<unknown, number | null>>(schema: Schema) =>
  z.string().max(30).transform(parseNumber).pipe(schema);
