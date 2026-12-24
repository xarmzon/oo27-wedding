export type Span = 4 | 5 | 6 | 7 | 12;

const fill = (cells: number, span: Span): Span[] => Array.from({ length: cells }, () => span);

/** How many of 12 columns each card takes, so that every row is full whatever the number of cards. */
export function storySpans(cells: number): Span[] {
  if (cells === 1) return [12];
  if (cells === 3) return [7, 5, 12];
  if (cells <= 4) return ([7, 5, 6, 6] as const).slice(0, cells);
  const rest = cells - 4;
  if (rest === 1) return [7, 5, 6, 6, 12];
  // One card over makes two rows of two, and two over make one.
  const halves = [0, 4, 2][rest % 3] ?? 0;
  return [7, 5, 6, 6, ...fill(rest - halves, 4), ...fill(halves, 6)];
}
