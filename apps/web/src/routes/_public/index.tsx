import { siteUrl } from '@oo27/core/site';
import { createFileRoute } from '@tanstack/react-router';
import { Countdown } from '@/features/countdown/countdown.tsx';
import { Footer } from '@/features/footer/footer.tsx';
import { Hero } from '@/features/hero/hero.tsx';
import { Marquee } from '@/features/hero/marquee.tsx';
import { OurDay } from '@/features/save-the-date/our-day.tsx';
import { SaveTheDate } from '@/features/save-the-date/save-the-date.tsx';
import { Splash } from '@/features/splash/splash.tsx';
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
  const home = Route.useLoaderData();
  return (
    <>
      <Splash names={`${home.bride.full} & ${home.groom.full}`} isoDay={home.isoDay} />
      <main>
        <Hero {...home} />
        <Marquee
          words={[
            `${home.bride.short} & ${home.groom.short}`,
            home.day,
            home.city.split(',')[0] ?? home.city,
            home.hashtag,
          ]}
        />
        <OurDay day={home.day} />
        <SaveTheDate {...home} />
        <Countdown weddingAt={home.weddingAt} />
      </main>
      <Footer
        bride={home.bride.short}
        groom={home.groom.short}
        day={home.day}
        hashtag={home.hashtag}
      />
    </>
  );
}
