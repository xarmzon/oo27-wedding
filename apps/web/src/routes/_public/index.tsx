import { siteUrl } from '@oo27/core/site';
import { createFileRoute } from '@tanstack/react-router';
import { getHome } from '@/server/home.ts';

export const Route = createFileRoute('/_public/')({
  loader: () => getHome(),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { title, description, picture } = loaderData;
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: `${siteUrl}/` },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        ...(picture
          ? [
              { property: 'og:image', content: picture.url },
              { property: 'og:image:width', content: '1200' },
              { property: 'og:image:height', content: '630' },
              { property: 'og:image:alt', content: picture.alt },
              { name: 'twitter:card', content: 'summary_large_image' },
            ]
          : []),
      ],
    };
  },
  component: Home,
});

function Home() {
  const { names, day, isoDay, city, hashtag } = Route.useLoaderData();
  return (
    <main className="grid min-h-svh place-content-center gap-3 p-6 text-center">
      <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
        Save the date for the wedding of
      </p>
      <h1 className="text-balance font-bold text-3xl text-primary leading-[1.1] tracking-[-0.03em] md:text-5xl">
        {names}
      </h1>
      <p className="text-lg">
        <time dateTime={isoDay}>{day}</time> · {city}
      </p>
      <p className="text-muted-foreground">{hashtag}</p>
    </main>
  );
}
