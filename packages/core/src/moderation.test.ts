import { expect, it } from 'vitest';
import {
  bannedTermSchema,
  formatScore,
  hasBannedTerm,
  moderationSearchSchema,
} from './moderation.ts';

it.each([
  ['WIN Free Cash now', ['free cash'], true],
  ['A first class couple', ['ass'], false],
  ['ass!', ['ass'], true],
  ['50% (off)', ['(off)'], true],
  ['Ọ̀rẹ́ mi', ['ọ̀rẹ́'], true],
  ['God bless you', [], false],
])('checks "%s" against %o', (text, terms, expected) => {
  expect(hasBannedTerm(text, terms)).toBe(expected);
});

it('stores banned words in lower case', () => {
  expect(bannedTermSchema.parse('  Free Cash ')).toBe('free cash');
  expect(bannedTermSchema.safeParse(' a ').success).toBe(false);
});

it('says what a score means', () => {
  expect(formatScore('quiz', 4)).toBe('4 right');
  expect(formatScore('puzzle', 1)).toBe('1 move');
  expect(formatScore('memory', 38)).toBe('38 seconds');
});

it('starts with the wishes that are waiting', () => {
  expect(moderationSearchSchema.parse({ tab: 'x', status: 'x' })).toEqual({
    tab: 'wishes',
    status: 'pending',
    game: 'quiz',
    page: 1,
  });
});
