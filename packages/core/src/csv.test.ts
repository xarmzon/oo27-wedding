import { expect, it } from 'vitest';
import { phoneCell, toCsv } from './csv.ts';

it('quotes, escapes and keeps Yoruba letters', () => {
  expect(
    toCsv(
      ['Name', 'People'],
      [
        ['Adé "Bàbá", Ọlá', 2],
        [null, 1],
      ],
    ),
  ).toBe('\uFEFFName,People\r\n"Adé ""Bàbá"", Ọlá",2\r\n,1\r\n');
});

it.each(['=HYPERLINK("x")', '+1', '-1', '@SUM(A1)'])('stops %s running as a formula', (value) => {
  expect(toCsv(['Name'], [[value]])).toContain(`'${value.slice(0, 1)}`);
});

it.each([
  ['+2348031234567', '0803 123 4567'],
  ['+447700900123', '(+44) 7700 900123'],
])('writes the phone number %s without an apostrophe', (e164, shown) => {
  expect(toCsv(['Phone'], [[phoneCell(e164)]])).toBe(`\uFEFFPhone\r\n${shown}\r\n`);
});
