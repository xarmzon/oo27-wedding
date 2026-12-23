import { photoUrl } from '@oo27/core/photos';
import { siteUrl } from '@oo27/core/site';
import { formatLongDay, toIsoDay } from '@oo27/core/time';
import { createServerFn } from '@tanstack/react-start';
import { siteContent } from './content.ts';

/** Only what the page shows. Whatever this returns can be read by every guest. */
export const getHome = createServerFn().handler(async () => {
  const { bride, groom, weddingAt, city, hashtag, sharing } = (await siteContent()).settings;
  const { title, description, photo } = sharing;
  return {
    names: `${bride.full} & ${groom.full}`,
    day: formatLongDay(weddingAt),
    isoDay: toIsoDay(new Date(weddingAt)),
    city,
    hashtag,
    title,
    description,
    picture: photo.key ? { url: `${siteUrl}${photoUrl(photo.key)}`, alt: photo.alt } : null,
  };
});
