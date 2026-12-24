import type { JoinForm } from '@oo27/core/public-api';

export type Answer = { id: string; form: JoinForm };

/** splash-script.tsx looks for this key too. */
const KEY = 'oo27-guests';
/** A family can share a phone. This only keeps the list short. */
const MOST = 12;

export const noAnswers: Answer[] = [];
let answers: Answer[] | undefined;
const listeners = new Set<() => void>();

const isAnswer = (value: Partial<Answer> | null): value is Answer =>
  typeof value?.id === 'string' && typeof value.form?.name === 'string';

/** Everyone signed up in this browser, the latest first. */
export function readAnswers(): Answer[] {
  if (answers) return answers;
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    answers = Array.isArray(kept) ? kept.filter(isAnswer) : noAnswers;
  } catch {
    answers = noAnswers;
  }
  return answers;
}

export function keepAnswer(answer: Answer, replaces?: string) {
  const others = readAnswers().filter(({ id }) => id !== answer.id && id !== replaces);
  answers = [answer, ...others].slice(0, MOST);
  try {
    localStorage.setItem(KEY, JSON.stringify(answers));
  } catch {
    // Without storage the answer is still sent. It just can't be changed after a refresh.
  }
  for (const listener of listeners) listener();
}

export function onAnswers(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
