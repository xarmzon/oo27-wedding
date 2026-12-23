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

export async function calendarResponse(): Promise<Response> {
  const event = weddingEvent((await siteContent()).settings);
  return new Response(toIcs(event, `wedding@${new URL(siteUrl).hostname}`), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="sayo-and-kayode.ics"',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
