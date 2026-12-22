import { expect, it } from 'vitest';
import { saveItemSchema } from './content.ts';
import { canReveal, percent } from './games.ts';

const errors = (kind: string, form: object) =>
  saveItemSchema
    .safeParse({ kind, form })
    .error?.issues.map(({ path, message }) => `${path.slice(1).join('.')}: ${message}`);

const quiz = {
  question: 'Where did we meet?',
  options: ['In class', 'In church'],
  correctIndex: 0,
  feedback: 'Small GLT.',
};

it('checks a quiz question', () => {
  expect(errors('quiz', quiz)).toBeUndefined();
  expect(errors('quiz', { ...quiz, correctIndex: -1 })).toEqual([
    'correctIndex: Mark the right answer',
  ]);
  expect(errors('quiz', { ...quiz, correctIndex: 2 })).toEqual([
    'correctIndex: Mark the right answer',
  ]);
  expect(errors('quiz', { ...quiz, options: ['In class'] })).toEqual([
    'options: Add at least 2 answers',
  ]);
  expect(errors('quiz', { ...quiz, options: ['In class', ' in CLASS '] })).toEqual([
    'options: Two answers are the same',
  ]);
  expect(errors('quiz', { ...quiz, options: ['', ''] })).toHaveLength(2);
  expect(errors('quiz', { ...quiz, options: ['In class', ' '] })).toEqual([
    'options.1: Enter an answer',
  ]);
});

it('opens the answers on the morning of the wedding in Lagos', () => {
  const wedding = '2027-06-26T10:00:00+01:00';
  expect(canReveal(wedding, new Date('2027-06-25T22:59:00Z'))).toBe(false);
  expect(canReveal(wedding, new Date('2027-06-25T23:00:00Z'))).toBe(true);
});

it('splits votes', () => {
  expect(percent(0, 0)).toBe(0);
  expect(percent(1, 3)).toBe(33);
});
