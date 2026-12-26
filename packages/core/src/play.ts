import type { Game } from './enums.ts';

type Random = () => number;
const below = (max: number, random: Random) => Math.floor(random() * max);

export function shuffle<Item>(items: readonly Item[], random: Random = Math.random): Item[] {
  const mixed = [...items];
  for (let last = mixed.length - 1; last > 0; last--) swap(mixed, last, below(last + 1, random));
  return mixed;
}

function swap<Item>(items: Item[], a: number, b: number) {
  [items[a], items[b]] = [items[b] as Item, items[a] as Item];
}

type Question = { question: string; options: string[]; correctIndex: number; feedback: string };

/** The questions of one game, with their answers in a new order. */
export const pickQuestions = (pool: readonly Question[], count: number, random?: Random) =>
  shuffle(pool, random)
    .slice(0, count)
    .map(({ question, options, correctIndex, feedback }) => ({
      question,
      feedback,
      options: shuffle(options, random),
      answer: options[correctIndex] ?? '',
    }));
export type PickedQuestion = ReturnType<typeof pickQuestions>[number];

export function quizVerdict(right: number, total: number): string {
  const share = right / total;
  if (share === 1) return 'Certified bestie of the couple. Front row seat!';
  if (share >= 0.8) return 'So close! You clearly know us.';
  if (share >= 0.6) return 'Not bad. Read our love story again!';
  if (share > 0) return 'Hmm… we need to hang out more!';
  return 'Did you even read our story? Try again!';
}

export const TILES = 9;

/**
 * Which piece lies in each place. All nine form one loop (Sattolo’s shuffle), so none starts where
 * it belongs and the photo always takes at least 8 swaps, which the server counts on.
 */
export function shuffleTiles(random: Random = Math.random): number[] {
  const tiles = Array.from({ length: TILES }, (_, piece) => piece);
  for (let last = TILES - 1; last > 0; last--) swap(tiles, last, below(last, random));
  return tiles;
}

export function swapTiles(tiles: readonly number[], a: number, b: number): number[] {
  const next = [...tiles];
  swap(next, a, b);
  return next;
}

export const isSolved = (tiles: readonly number[]) => tiles.every((piece, at) => piece === at);

export const PAIRS = 6;

/** Two cards of each pair, by the number of the pair. */
export const dealCards = (random?: Random): number[] =>
  shuffle(
    Array.from({ length: PAIRS * 2 }, (_, card) => card % PAIRS),
    random,
  );

/** 95 becomes “1:35”. */
export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** As the leaderboard shows it. */
export function scoreText(game: Game, value: number): string {
  if (game === 'quiz') return `${value} right`;
  return game === 'puzzle' ? `${value} moves` : formatClock(value);
}
