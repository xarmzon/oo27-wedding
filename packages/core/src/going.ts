/** Where each range starts. From 500 they go up by the hundred. */
const starts = [1, 10, 25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500];

/** Guests see about how many are coming, such as “200–249”, and never the exact number. */
export function goingRange(people: number): string | null {
  if (people < 1) return null;
  const hundred = Math.floor(people / 100) * 100;
  if (people >= 500) return `${format(hundred)}–${format(hundred + 99)}`;
  const next = starts.findIndex((start) => start > people);
  return `${starts[next - 1]}–${(starts[next] ?? 0) - 1}`;
}

const format = (number: number) => number.toLocaleString('en-GB');
