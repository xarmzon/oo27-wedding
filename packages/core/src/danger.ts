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

/** What guests send in, in the order the screens list it. */
export const guestData = {
  signups: ['sign-up', 'sign-ups'],
  orders: ['order', 'orders'],
  wishes: ['wish', 'wishes'],
  songs: ['song', 'songs'],
  votes: ['vote', 'votes'],
  scores: ['score', 'scores'],
} as const;
export type GuestCounts = Record<keyof typeof guestData, number>;

export const listCounts = (counts: GuestCounts) =>
  new Intl.ListFormat('en-GB').format(
    Object.entries(guestData).flatMap(([key, [one, many]]) => {
      const total = counts[key as keyof GuestCounts];
      return total > 0 ? `${total.toLocaleString('en-GB')} ${total === 1 ? one : many}` : [];
    }),
  );

/** Phone numbers are needed up to and on the day, so they can only go after it. */
export const canAnonymise = (weddingAt: string | null, now = new Date()) =>
  weddingAt !== null && daysUntil(weddingAt, now) < 0;
