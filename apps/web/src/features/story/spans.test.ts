import { expect, it } from 'vitest';
import { storySpans } from './spans.ts';

it('is the approved design for six milestones and the quote', () => {
  expect(storySpans(7)).toEqual([7, 5, 6, 6, 4, 4, 4]);
});

it.each(Array.from({ length: 16 }, (_, cells) => cells))(
  'fills every row with %i cards',
  (cells) => {
    const spans = storySpans(cells);
    expect(spans).toHaveLength(cells);
    let row = 0;
    for (const span of spans) {
      row += span;
      expect(row).toBeLessThanOrEqual(12);
      if (row === 12) row = 0;
    }
    expect(row).toBe(0);
  },
);
