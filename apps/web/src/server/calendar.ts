import type { AllDayEvent } from '@oo27/core/calendar';
import { toIcs } from '@oo27/core/calendar';
import { siteUrl } from '@oo27/core/site';
import { toIsoDay } from '@oo27/core/time';
import { siteContent } from './content.ts';
import type { Snapshot } from './services/snapshot.ts';

export const weddingEvent = (settings: Snapshot['settings']): AllDayEvent => ({
  title: `${settings.bride.short} & ${settings.groom.short}’s wedding`,
  isoDay: toIsoDay(new Date(settings.weddingAt)),
  place: settings.venue ? `${settings.venue}, ${settings.city}` : settings.city,
  details: settings.hashtag,
  url: siteUrl,
});

/** The day the link to the live stream appears. */
export const streamDay = ({ liveStreamOpensAt, weddingAt }: Snapshot['settings']) =>
  liveStreamOpensAt ?? weddingAt;

export const streamEvent = (settings: Snapshot['settings']): AllDayEvent => ({
  title: `Watch ${settings.bride.short} & ${settings.groom.short}’s wedding live`,
  isoDay: toIsoDay(new Date(streamDay(settings))),
  place: 'Online',
  details: 'The link to watch is on our site.',
  url: `${siteUrl}/#on-the-day`,
  remindAt: 8,
});

export const weddingCalendar = async () =>
  calendarResponse(weddingEvent((await siteContent()).settings), 'wedding', 'sayo-and-kayode');

export const streamCalendar = async () =>
  calendarResponse(streamEvent((await siteContent()).settings), 'live-stream', 'watch-live');

function calendarResponse(event: AllDayEvent, id: string, file: string): Response {
  return new Response(toIcs(event, `${id}@${new URL(siteUrl).hostname}`), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="${file}.ics"`,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
