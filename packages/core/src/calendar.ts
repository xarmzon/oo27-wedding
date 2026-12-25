/** The month around `2027-06-26` in weeks from Sunday, with null for the empty squares. */
export function monthGrid(isoDay: string): (number | null)[] {
  const [year = 0, month = 1] = isoDay.split('-').map(Number);
  const before = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((before + days) / 7) * 7 }, (_, square) => {
    const day = square - before + 1;
    return day >= 1 && day <= days ? day : null;
  });
}

export type AllDayEvent = {
  title: string;
  /** `2027-06-26` */
  isoDay: string;
  place: string;
  details: string;
  url: string;
  /** The hour of that morning to remind them, by their own clock. */
  remindAt?: number;
};

const compact = (isoDay: string) => isoDay.replaceAll('-', '');

/** Calendars end an all-day event on the day after it. */
function dayAfter(isoDay: string): string {
  const day = new Date(`${isoDay}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, (character) => `\\${character}`).replace(/\r?\n/g, '\\n');

const encoder = new TextEncoder();

/** A line may hold 75 bytes, and a longer one goes on after a space on the next. */
function fold(line: string): string {
  const lines = [''];
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 74) {
      lines.push('');
      bytes = 0;
    }
    lines[lines.length - 1] += character;
    bytes += size;
  }
  return lines.join('\r\n ');
}

/** An `.ics` file. The same `uid` updates the event instead of adding a second one. */
export function toIcs(event: AllDayEvent, uid: string, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  return `${[
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OO27//Save the date//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(event.isoDay)}`,
    `DTEND;VALUE=DATE:${compact(dayAfter(event.isoDay))}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(event.place)}`,
    `DESCRIPTION:${escapeText(`${event.details}\n${event.url}`)}`,
    `URL:${event.url}`,
    'TRANSP:TRANSPARENT',
    ...(event.remindAt === undefined
      ? []
      : [
          'BEGIN:VALARM',
          'ACTION:DISPLAY',
          `DESCRIPTION:${escapeText(event.title)}`,
          `TRIGGER:PT${event.remindAt}H`,
          'END:VALARM',
        ]),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map(fold)
    .join('\r\n')}\r\n`;
}

export const googleCalendarUrl = (event: AllDayEvent) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${compact(event.isoDay)}/${compact(dayAfter(event.isoDay))}`,
    location: event.place,
    details: `${event.details}\n${event.url}`,
  })}`;
