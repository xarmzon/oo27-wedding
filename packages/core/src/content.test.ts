import { expect, it } from 'vitest';
import { hasPlaceholder, isOpenOn, memoryFormSchema, unlockTime } from './content.ts';
import { noPhoto } from './photos.ts';
import { formatDayTime, toClock, toIsoDay } from './time.ts';

it.each([
  [{ name: '[Name]' }, true],
  [{ role: 'Best man', line: 'Kayode’s day-one guy' }, false],
  [{ text: 'Rates from [₦ per night]', n: 1 }, true],
  [{ text: 'An empty [] is just text', image: null }, false],
])('finds text that still needs the couple in %o', (row, expected) => {
  expect(hasPlaceholder(row)).toBe(expected);
});

it('turns a Lagos day and time into UTC, and back', () => {
  const iso = unlockTime({ day: '2027-01-26', time: '00:00' });
  expect(iso).toBe('2027-01-25T23:00:00.000Z');
  expect([toIsoDay(new Date(iso)), toClock(iso)]).toEqual(['2027-01-26', '00:00']);
  expect(formatDayTime(iso)).toBe('26 Jan 2027, 00:00');
});

it('opens a memory on its own day', () => {
  const unlockAt = unlockTime({ day: '2027-01-26', time: '18:30' });
  expect(isOpenOn(unlockAt, '2027-01-25')).toBe(false);
  expect(isOpenOn(unlockAt, '2027-01-26')).toBe(true);
});

it('refuses a time that doesn’t exist', () => {
  const memory = { title: 'A', text: 'B', day: '2027-01-26', photo: noPhoto };
  expect(memoryFormSchema.safeParse({ ...memory, time: '24:00' }).success).toBe(false);
  expect(memoryFormSchema.safeParse({ ...memory, time: '09:05' }).success).toBe(true);
});
