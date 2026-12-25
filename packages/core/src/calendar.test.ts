import { expect, it } from 'vitest';
import { googleCalendarUrl, monthGrid, toIcs } from './calendar.ts';

const event = {
  title: 'Sayo & Kayode’s wedding',
  isoDay: '2027-06-30',
  place: 'Akure, Ondo State',
  details: '#OOBecomingAdelolas27',
  url: 'https://example.com',
};

it('lays the month out in whole weeks from Sunday', () => {
  const june = monthGrid('2027-06-26');
  expect(june.slice(0, 4)).toEqual([null, null, 1, 2]);
  expect(june).toHaveLength(35);
  // The last column is Saturday.
  expect(june.indexOf(26) % 7).toBe(6);
});

it('writes an all-day event that ends the next day, with commas escaped', () => {
  const ics = toIcs(event, 'day@example.com', new Date('2026-12-23T10:00:00.123Z'));
  expect(ics).toContain('DTSTAMP:20261223T100000Z\r\n');
  expect(ics).toContain('DTSTART;VALUE=DATE:20270630\r\nDTEND;VALUE=DATE:20270701\r\n');
  expect(ics).toContain('LOCATION:Akure\\, Ondo State\r\n');
  expect(ics).toContain('DESCRIPTION:#OOBecomingAdelolas27\\nhttps://example.com\r\n');
});

it('reminds them that morning, only when asked to', () => {
  expect(toIcs(event, 'x')).not.toContain('VALARM');
  expect(toIcs({ ...event, remindAt: 8 }, 'x')).toContain(
    'BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Sayo & Kayode’s wedding\r\nTRIGGER:PT8H\r\nEND:VALARM\r\nEND:VEVENT',
  );
});

it('folds long lines without cutting a Yoruba letter in half', () => {
  const title = 'Ọlọ́run'.repeat(20);
  const ics = toIcs({ ...event, title }, 'x');
  for (const line of ics.split('\r\n')) {
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  }
  expect(ics.replaceAll('\r\n ', '')).toContain(`SUMMARY:${title}`);
});

it('links to a filled-in Google Calendar event', () => {
  const { searchParams } = new URL(googleCalendarUrl(event));
  expect(searchParams.get('dates')).toBe('20270630/20270701');
  expect(searchParams.get('text')).toBe('Sayo & Kayode’s wedding');
});
