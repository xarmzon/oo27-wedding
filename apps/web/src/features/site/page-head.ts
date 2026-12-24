import { siteUrl } from '@oo27/core/site';
import type { getHome } from '@/server/home.ts';

type Details = Pick<Awaited<ReturnType<typeof getHome>>, 'title' | 'description' | 'picture'>;

/** What search engines and shared links show, from the sharing details in Settings. */
export const pageHead = (path: string, { title, description, picture }: Details) => ({
  meta: [
    { title },
    { name: 'description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:locale', content: 'en_GB' },
    { property: 'og:url', content: `${siteUrl}${path}` },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: picture.url },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: picture.alt },
    { name: 'twitter:card', content: 'summary_large_image' },
  ],
  links: [{ rel: 'canonical', href: `${siteUrl}${path}` }],
});
