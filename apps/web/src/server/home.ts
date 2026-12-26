import { env } from 'cloudflare:workers';
import { googleCalendarUrl } from '@oo27/core/calendar';
import { googleMapsUrl } from '@oo27/core/maps';
import { photoUrl } from '@oo27/core/photo-url';
import { siteUrl } from '@oo27/core/site';
import { formatDayMonth, formatLongDay, formatWeddingDay, toIsoDay } from '@oo27/core/time';
import { createServerFn } from '@tanstack/react-start';
import { streamDay, streamEvent, weddingEvent } from './calendar.ts';
import { siteContent } from './content.ts';
import { publicVault } from './services/vault.ts';

/** Only what the page shows. Whatever this returns can be read by every guest. */
export const getHome = createServerFn().handler(async () => {
  const content = await siteContent();
  const { settings, memories, story, moments, travelTabs, travel, asoPackages, squad, faq } =
    content;
  const { bride, groom, weddingAt, city, venue, hashtag, hero, sharing } = settings;
  const { title, description, photo } = sharing;
  return {
    bride: { full: bride.full, short: bride.short },
    groom: { full: groom.full, short: groom.short },
    longDay: formatLongDay(weddingAt),
    day: formatWeddingDay(weddingAt),
    weddingAt,
    isoDay: toIsoDay(new Date(weddingAt)),
    city,
    venue,
    hashtag,
    googleUrl: googleCalendarUrl(weddingEvent(settings)),
    photo: hero?.key ? hero : null,
    vault: publicVault(memories),
    story,
    moments,
    squad,
    faq,
    /** The answers too: the game runs in the browser, and only for fun. */
    quiz: content.quiz.map(({ question, options, correctIndex, feedback }) => ({
      question,
      options,
      correctIndex,
      feedback,
    })),
    perGame: settings.perGame,
    likely: content.likely.map(({ id, question }) => ({ id, question })),
    predictions: content.predictions.map(({ id, question, options }) => ({
      id,
      question,
      options,
    })),
    revealDay: formatDayMonth(weddingAt),
    puzzle: content.puzzle.flatMap(({ imageKey }) => imageKey ?? []),
    quote: settings.storyQuote,
    fromOptions: settings.fromOptions,
    maxParty: settings.maxParty,
    travel: travelTabs
      .map(({ key, label, tip }) => ({
        key,
        label,
        tip,
        items: travel
          .filter(({ tabKey }) => tabKey === key)
          .map(({ id, cityKey, icon, title, meta, text }) => ({
            id,
            cityKey,
            icon,
            title,
            meta,
            text,
          })),
      }))
      .filter(({ items }) => items.length > 0),
    asoPackages: asoPackages.map(({ id, name, description, priceKobo, swatches }) => ({
      id,
      name,
      description,
      priceKobo,
      swatches,
    })),
    asoDeadline: settings.asoEbiDeadline && formatWeddingDay(settings.asoEbiDeadline),
    stream: {
      opensAt: streamDay(settings),
      day: formatDayMonth(streamDay(settings)),
      googleUrl: googleCalendarUrl(streamEvent(settings)),
    },
    uploadsDay: formatDayMonth(settings.guestUploadsOpenAt ?? weddingAt),
    mapUrl: googleMapsUrl(venue ? `${venue}, ${city}` : city),
    turnstileKey: env.TURNSTILE_SITE_KEY,
    title,
    description,
    picture: photo.key
      ? { url: `${siteUrl}${photoUrl(photo.key)}`, alt: photo.alt }
      : {
          url: `${siteUrl}/share.jpg`,
          alt: `${bride.full} and ${groom.full} beside a 27 written in their names`,
        },
  };
});
