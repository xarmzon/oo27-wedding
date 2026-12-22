import { expect, it } from 'vitest';
import { toCsv } from './csv.ts';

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
