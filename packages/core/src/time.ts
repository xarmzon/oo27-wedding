const lagos = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', ...options });

const day = lagos({ day: 'numeric', month: 'short', year: 'numeric' });
const isoDay = lagos({ year: 'numeric', month: '2-digit', day: '2-digit' });

export const formatDay = (iso: string) => day.format(new Date(iso));

/** `2027-03-31` in Lagos, for files and date inputs. */
export function toIsoDay(date: Date): string {
  const [d, m, y] = isoDay.format(date).split('/');
  return `${y}-${m}-${d}`;
}

const DAY = 86_400_000;

/** Counts calendar days in Lagos: 0 is today, and a day that has passed is negative. */
export const daysUntil = (iso: string, now = new Date()) =>
  Math.round((Date.parse(toIsoDay(new Date(iso))) - Date.parse(toIsoDay(now))) / DAY);
