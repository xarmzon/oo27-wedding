import { expect, it } from 'vitest';
import { formatNumberInput, parseNumber } from './numbers.ts';

it.each([
  ['', 2, ''],
  ['0', 2, '0'],
  ['0045000', 2, '45,000'],
  ['1234567.891', 2, '1,234,567.89'],
  ['1000.', 2, '1,000.'],
  ['.5', 2, '0.5'],
  ['1.2.3', 2, '1.23'],
  ['₦45,000', 2, '45,000'],
  ['12.7', 0, '12'],
])('formats "%s" with %s decimals as "%s"', (text, decimals, expected) => {
  expect(formatNumberInput(text, decimals)).toBe(expected);
});

it('reads the number back', () => {
  expect(parseNumber('1,234,567.89')).toBe(1_234_567.89);
  expect(parseNumber(' ')).toBeNull();
  expect(parseNumber('ten')).toBeNaN();
});
