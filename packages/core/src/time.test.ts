import { expect, it } from 'vitest';
import {
  daysUntil,
  formatAgo,
  formatDay,
  formatDayMonth,
  formatDaysLeft,
  formatLongDay,
  formatShortDay,
  formatWeddingDay,
  toIsoDay,
} from './time.ts';

it('uses the date in Lagos, not UTC', () => {
  expect(toIsoDay(new Date('2027-03-31T23:30:00Z'))).toBe('2027-04-01');
  expect(formatDay('2027-03-31T23:30:00Z')).toBe('1 Apr 2027');
  expect(formatShortDay('2027-03-31T23:30:00Z')).toBe('1 Apr');
  expect(formatLongDay('2027-06-25T23:30:00Z')).toBe('Saturday, 26 June 2027');
  expect(formatWeddingDay('2027-06-25T23:30:00Z')).toBe('26 June 2027');
  expect(formatDayMonth('2027-06-25T23:30:00Z')).toBe('26 June');
});

it.each([
  ['2027-03-31T00:01:00+01:00', 0],
  ['2027-03-30T00:01:00+01:00', 1],
  ['2027-04-01T00:01:00+01:00', -1],
])('counts days to the deadline from %s', (now, days) => {
  expect(daysUntil('2027-03-31T23:59:59+01:00', new Date(now))).toBe(days);
});

it.each([
  ['2027-01-24T12:00:00+01:00', 'in 2 days'],
  ['2027-01-25T23:59:00+01:00', 'tomorrow'],
  ['2027-01-26T00:01:00+01:00', 'today'],
])('says how long is left from %s', (now, expected) => {
  expect(formatDaysLeft('2027-01-26T00:00:00+01:00', new Date(now))).toBe(expected);
});

it.each([
  ['2027-01-10T11:59:40Z', 'Just now'],
  ['2027-01-10T11:55:00Z', '5 minutes ago'],
  ['2027-01-10T09:30:00Z', '2 hours ago'],
  ['2027-01-09T09:00:00Z', 'yesterday'],
  ['2027-01-04T09:00:00Z', '6 days ago'],
  ['2026-12-20T09:00:00Z', '20 Dec 2026'],
])('says how long ago %s was', (at, expected) => {
  expect(formatAgo(at, new Date('2027-01-10T12:00:00Z'))).toBe(expected);
});
