/** Where the progress bar starts. */
const launchedAt = Date.parse('2026-12-15T00:00:00+01:00');

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function countdown(weddingAt: string, now: number) {
  const end = Date.parse(weddingAt);
  const left = Math.max(0, end - now);
  const travelled = (now - launchedAt) / (end - launchedAt);
  return {
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / HOUR),
    minutes: Math.floor((left % HOUR) / MINUTE),
    seconds: Math.floor((left % MINUTE) / SECOND),
    /** Rounded down, so it says 100 only once the wedding has begun. */
    percent: Math.floor(Math.min(1, Math.max(0, travelled)) * 100),
    hasBegun: left === 0,
  };
}
