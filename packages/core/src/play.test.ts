import { expect, it } from 'vitest';
import {
  dealCards,
  isSolved,
  pickQuestions,
  quizVerdict,
  scoreText,
  shuffleTiles,
  swapTiles,
  TILES,
} from './play.ts';

/** The same numbers every time, so a failure can be repeated. */
function numbers(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}
const rounds = Array.from({ length: 200 }, (_, i) => numbers(i + 1));

/** Puts one piece in its place with every swap, which is the fewest there can be. */
function fewestSwaps(start: number[]) {
  let tiles = start;
  let moves = 0;
  while (!isSolved(tiles)) {
    const at = tiles.findIndex((piece, place) => piece !== place);
    tiles = swapTiles(tiles, at, tiles[at] as number);
    moves++;
  }
  return moves;
}

it('always takes at least 8 swaps to rebuild the photo, and can always be done', () => {
  for (const random of rounds) {
    const tiles = shuffleTiles(random);
    expect(tiles.toSorted((a, b) => a - b)).toEqual([...Array(TILES).keys()]);
    expect(tiles.some((piece, place) => piece === place)).toBe(false);
    expect(fewestSwaps(tiles)).toBe(8);
  }
});

it('picks different questions, and keeps the right answer of each', () => {
  const pool = Array.from({ length: 15 }, (_, i) => ({
    question: `Question ${i}`,
    options: [`wrong ${i}`, `right ${i}`, `other ${i}`],
    correctIndex: 1,
    feedback: '',
  }));
  for (const random of rounds) {
    const picked = pickQuestions(pool, 5, random);
    expect(new Set(picked.map(({ question }) => question)).size).toBe(5);
    for (const { question, options, answer } of picked) {
      expect(answer).toBe(question.replace('Question', 'right'));
      expect(options).toHaveLength(3);
      expect(options).toContain(answer);
    }
  }
});

it('deals two of every card', () => {
  for (const random of rounds) {
    expect(dealCards(random).toSorted((a, b) => a - b)).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
  }
});

it('has a word for every quiz result, however many questions there are', () => {
  expect([0, 1, 2, 3, 4, 5].map((right) => quizVerdict(right, 5))).toEqual([
    'Did you even read our story? Try again!',
    'Hmm… we need to hang out more!',
    'Hmm… we need to hang out more!',
    'Not bad. Read our love story again!',
    'So close! You clearly know us.',
    'Certified bestie of the couple. Front row seat!',
  ]);
  expect(quizVerdict(3, 3)).toMatch(/^Certified/);
});

it('writes scores', () => {
  expect(scoreText('quiz', 4)).toBe('4 right');
  expect(scoreText('puzzle', 12)).toBe('12 moves');
  expect(scoreText('memory', 95)).toBe('1:35');
});
