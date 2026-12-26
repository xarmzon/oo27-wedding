import { expect, it } from 'vitest';
import { canAnonymise, confirmSchema, listCounts } from './danger.ts';

it.each([
  ['delete', true],
  [' Delete ', true],
  ['', false],
  ['export', false],
])('typing “%s” to delete the samples: %s', (word, expected) => {
  expect(confirmSchema('purge').safeParse({ word }).success).toBe(expected);
});

it('says what there is, and leaves out what there is not', () => {
  const none = {
    signups: 0,
    orders: 0,
    wishes: 0,
    songs: 0,
    votes: 0,
    scores: 0,
    expenses: 0,
    budgets: 0,
    calculations: 0,
    tasks: 0,
    notes: 0,
  };
  expect(listCounts(none)).toBe('');
  expect(listCounts({ ...none, signups: 1, wishes: 2, votes: 1200 })).toBe(
    '1 sign-up, 2 wishes and 1,200 votes',
  );
});

it.each([
  [null, false],
  ['2027-06-26T09:00:00Z', false],
  ['2027-06-25T09:00:00Z', true],
])('on 26 June, with the wedding at %s, guests can be anonymised: %s', (at, expected) => {
  expect(canAnonymise(at, new Date('2027-06-26T20:00:00Z'))).toBe(expected);
});
