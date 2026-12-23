import { photoUrl } from '@oo27/core/photo-url';
import { siteUrl } from '@oo27/core/site';
import { formatLongDay, formatWeddingDay, toIsoDay } from '@oo27/core/time';
import { createServerFn } from '@tanstack/react-start';
import { siteContent } from './content.ts';

/** Only what the page shows. Whatever this returns can be read by every guest. */
export const getHome = createServerFn().handler(async () => {
  const { bride, groom, weddingAt, city, hashtag, hero, sharing } = (await siteContent()).settings;
  const { title, description, photo } = sharing;
  return {
    bride: { full: bride.full, short: bride.short },
    groom: { full: groom.full, short: groom.short },
    longDay: formatLongDay(weddingAt),
    day: formatWeddingDay(weddingAt),
    isoDay: toIsoDay(new Date(weddingAt)),
    city,
    hashtag,
    photo: hero?.key ? hero : null,
    title,
    description,
    picture: photo.key ? { url: `${siteUrl}${photoUrl(photo.key)}`, alt: photo.alt } : null,
  };
});
