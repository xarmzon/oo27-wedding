import { expect, it } from 'vitest';
import { goingRange } from './going.ts';

it.each([
  [0, null],
  [1, '1–9'],
  [9, '1–9'],
  [10, '10–24'],
  [49, '25–49'],
  [99, '50–99'],
  [214, '200–249'],
  [499, '450–499'],
  [500, '500–599'],
  [1204, '1,200–1,299'],
])('shows %i people as %s', (people, range) => {
  expect(goingRange(people)).toBe(range);
});
