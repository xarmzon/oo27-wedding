import { z } from 'zod';
import { type Game, games, moderationModes, moderationStatuses } from './enums.ts';

export const moderationTabs = ['wishes', 'songs', 'leaderboard', 'rules'] as const;
export const REVIEWS_PER_PAGE = 50;
export const LEADERBOARD_SIZE = 50;

export const reviewKinds = ['wishes', 'songs'] as const;
export type ReviewKind = (typeof reviewKinds)[number];

export const reviewSearchSchema = z.object({
  status: z.enum(moderationStatuses).catch('pending'),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type ReviewSearch = z.output<typeof reviewSearchSchema>;

export const moderationSearchSchema = reviewSearchSchema.extend({
  tab: z.enum(moderationTabs).catch('wishes'),
  game: z.enum(games).catch('quiz'),
});
export type ModerationSearch = z.output<typeof moderationSearchSchema>;

const id = z.ulid();
const ids = z.array(id).min(1).max(REVIEWS_PER_PAGE);

export const setReviewStatusSchema = z.object({
  kind: z.enum(reviewKinds),
  ids,
  status: z.enum(moderationStatuses),
});

export const songFormSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(120, 'Use 120 characters or fewer'),
  artist: z.string().trim().min(1, 'Enter an artist').max(120, 'Use 120 characters or fewer'),
});
export type SongForm = z.input<typeof songFormSchema>;
export const updateSongSchema = z.object({ id, form: songFormSchema });
export const mergeSongsSchema = z.object({ keep: id, ids: ids.min(2) });

export const gameSchema = z.enum(games);
export const setScoreHiddenSchema = z.object({ id, hidden: z.boolean() });

export const bannedTermSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Use at least 2 characters')
  .max(60, 'Use 60 characters or fewer');
export const termFormSchema = z.object({ term: bannedTermSchema });

export const moderationModesSchema = z.object({
  wishes: z.enum(moderationModes),
  songs: z.enum(moderationModes),
});
export type ModerationModes = z.output<typeof moderationModesSchema>;

/** Matches whole words, so banning “ass” leaves “class” alone. */
export function hasBannedTerm(text: string, terms: readonly string[]): boolean {
  const lower = text.toLowerCase();
  return terms.some((term) => {
    const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, 'u').test(lower);
  });
}

export function formatScore(game: Game, value: number): string {
  if (game === 'quiz') return `${value} right`;
  const unit = game === 'puzzle' ? 'move' : 'second';
  return `${value} ${unit}${value === 1 ? '' : 's'}`;
}
