const lagos = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', ...options });

const day = lagos({ day: 'numeric', month: 'short', year: 'numeric' });
const clock = lagos({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const isoDay = lagos({ year: 'numeric', month: '2-digit', day: '2-digit' });

const longDay = lagos({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const dayMonth = lagos({ day: 'numeric', month: 'long', year: 'numeric' });

/** `Saturday, 26 June 2027`, whichever comma the browser or server prefers. */
export function formatLongDay(iso: string): string {
  const [weekday, ...rest] = longDay.format(new Date(iso)).replace(',', '').split(' ');
  return `${weekday}, ${rest.join(' ')}`;
}

/** `26 June 2027` */
export const formatWeddingDay = (iso: string) => dayMonth.format(new Date(iso));

/** `26 June` */
export const formatDayMonth = (iso: string) => formatWeddingDay(iso).replace(/ \d{4}$/, '');

export const formatDay = (iso: string) => day.format(new Date(iso));

/** `26 Jan` */
export const formatShortDay = (iso: string) => formatDay(iso).split(' ').slice(0, 2).join(' ');

/** `2027-03-31` in Lagos, for files and date inputs. */
export function toIsoDay(date: Date): string {
  const [d, m, y] = isoDay.format(date).split('/');
  return `${y}-${m}-${d}`;
}

const DAY = 86_400_000;

/** Counts calendar days in Lagos: 0 is today, and a day that has passed is negative. */
export const daysUntil = (iso: string, now = new Date()) =>
  Math.round((Date.parse(toIsoDay(new Date(iso))) - Date.parse(toIsoDay(now))) / DAY);

/** `in 33 days`, `tomorrow` or `today` */
export function formatDaysLeft(iso: string, now: Date): string {
  const days = daysUntil(iso, now);
  if (days < 1) return 'today';
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}

/** `08:30` in Lagos, for time inputs. */
export const toClock = (iso: string) => clock.format(new Date(iso));

const ago = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

/** `5 minutes ago`, then the date once it is over a week old. */
export function formatAgo(iso: string, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - Date.parse(iso)) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return ago.format(-minutes, 'minute');
  if (minutes < 24 * 60) return ago.format(-Math.floor(minutes / 60), 'hour');
  const days = -daysUntil(iso, now);
  return days <= 7 ? ago.format(-days, 'day') : formatDay(iso);
}

export const formatDayTime = (iso: string) => `${formatDay(iso)}, ${toClock(iso)}`;

/** Lagos has no summer time, so it is always an hour ahead of UTC. */
export const fromLagos = (isoDay: string, time: string) =>
  new Date(`${isoDay}T${time}:00+01:00`).toISOString();
