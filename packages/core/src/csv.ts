import { formatPhone } from './phone.ts';

type Cell = string | number | null;

/**
 * Guests type these values, so a cell that a spreadsheet would run as a formula gets a leading
 * apostrophe.
 */
function cell(value: Cell): string {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Brackets keep `+44` from reading as a formula, which would add an apostrophe to the number. */
export const phoneCell = (e164: string) => formatPhone(e164).replace(/^\+\d+/, '($&)');

/** The byte order mark makes Excel read the file as UTF-8, so Yoruba letters survive. */
export function toCsv(header: string[], rows: Cell[][]): string {
  return `\uFEFF${[header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
