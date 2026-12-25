import { z } from 'zod';
import { daysUntil } from './time.ts';

export const dangerActions = ['export', 'purge', 'anonymise'] as const;
export type DangerAction = (typeof dangerActions)[number];

/** What an admin types before each one runs. */
export const confirmWords: Record<DangerAction, string> = {
  export: 'export',
  purge: 'delete',
  anonymise: 'anonymise',
};

/** Capitals don't matter: phones add one by themselves. */
export const confirmSchema = (action: DangerAction) =>
  z.object({
    word: z
      .string()
      .trim()
      .toLowerCase()
      .refine((word) => word === confirmWords[action], `The word is “${confirmWords[action]}”`),
  });

/** Everything that can be made up for trying things out, in the order the screens list it. */
export const sampleData = {
  signups: ['sign-up', 'sign-ups'],
  orders: ['order', 'orders'],
  wishes: ['wish', 'wishes'],
  songs: ['song', 'songs'],
  votes: ['vote', 'votes'],
  scores: ['score', 'scores'],
  expenses: ['expense', 'expenses'],
  budgets: ['budget', 'budgets'],
  calculations: ['calculation', 'calculations'],
  tasks: ['card', 'cards'],
  notes: ['note', 'notes'],
} as const;
export type SampleCounts = Record<keyof typeof sampleData, number>;

export const listCounts = (counts: SampleCounts) =>
  new Intl.ListFormat('en-GB').format(
    Object.entries(sampleData).flatMap(([key, [one, many]]) => {
      const total = counts[key as keyof SampleCounts];
      return total > 0 ? `${total.toLocaleString('en-GB')} ${total === 1 ? one : many}` : [];
    }),
  );

/** Phone numbers are needed up to and on the day, so they can only go after it. */
export const canAnonymise = (weddingAt: string | null, now = new Date()) =>
  weddingAt !== null && daysUntil(weddingAt, now) < 0;
