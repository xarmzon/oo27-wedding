import { z } from 'zod';
import { toIsoDay } from './time.ts';

export const gameTabs = ['quiz', 'puzzle', 'likely', 'predictions'] as const;
export const gamesSearchSchema = z.object({ tab: z.enum(gameTabs).catch('quiz') });
export type GamesSearch = z.output<typeof gamesSearchSchema>;

export const PER_GAME = { min: 3, max: 10, default: 5 };
export const perGameSchema = z.object({
  perGame: z.number().int().min(PER_GAME.min).max(PER_GAME.max),
});

const id = z.ulid();
export const resetVotesSchema = z.object({ id });
/** Null means the couple hasn't said yet. */
export const setAnswerSchema = z.object({ id, answerIndex: z.number().int().min(0).nullable() });
export const revealSchema = z.object({ id, revealed: z.boolean() });

/** Answers can be shown from the morning of the wedding, in Lagos. */
export const canReveal = (weddingAt: string, now = new Date()) =>
  toIsoDay(now) >= toIsoDay(new Date(weddingAt));

export const percent = (count: number, total: number) =>
  total === 0 ? 0 : Math.round((count / total) * 100);
