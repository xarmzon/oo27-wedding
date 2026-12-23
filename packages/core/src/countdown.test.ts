import { expect, it } from 'vitest';
import { countdown } from './countdown.ts';

const weddingAt = '2027-06-26T10:00:00+01:00';
const at = (iso: string) => countdown(weddingAt, Date.parse(iso));

it('splits what is left into days, hours, minutes and seconds', () => {
  expect(at('2027-06-24T08:57:56+01:00')).toMatchObject({
    days: 2,
    hours: 1,
    minutes: 2,
    seconds: 4,
    hasBegun: false,
  });
});

it('goes from 0% on the day the site opened to 100% at the ceremony', () => {
  expect(at('2026-12-01T00:00:00+01:00').percent).toBe(0);
  expect(at('2026-12-15T00:00:00+01:00').percent).toBe(0);
  expect(at('2027-03-21T17:00:00+01:00').percent).toBe(50);
  expect(at('2027-06-26T09:59:59+01:00').percent).toBe(99);
  expect(at('2027-06-26T10:00:00+01:00').percent).toBe(100);
});

it('stays at zero after the wedding', () => {
  expect(at('2027-07-01T00:00:00+01:00')).toEqual({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    percent: 100,
    hasBegun: true,
  });
});
