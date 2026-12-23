import { expect, it } from 'vitest';
import { daysUntil, formatDay, formatLongDay, toIsoDay } from './time.ts';

it('uses the date in Lagos, not UTC', () => {
  expect(toIsoDay(new Date('2027-03-31T23:30:00Z'))).toBe('2027-04-01');
  expect(formatDay('2027-03-31T23:30:00Z')).toBe('1 Apr 2027');
  expect(formatLongDay('2027-06-25T23:30:00Z')).toBe('Saturday, 26 June 2027');
});

it.each([
  ['2027-03-31T00:01:00+01:00', 0],
  ['2027-03-30T00:01:00+01:00', 1],
  ['2027-04-01T00:01:00+01:00', -1],
])('counts days to the deadline from %s', (now, days) => {
  expect(daysUntil('2027-03-31T23:59:59+01:00', new Date(now))).toBe(days);
});
