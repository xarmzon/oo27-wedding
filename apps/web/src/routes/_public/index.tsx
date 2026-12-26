import { siteUrl } from '@oo27/core/site';
import { weddingStructuredData } from '@oo27/core/structured-data';
import { createFileRoute } from '@tanstack/react-router';
import { Countdown } from '@/features/countdown/countdown.tsx';
import { Faq } from '@/features/faq/faq.tsx';
import { Footer } from '@/features/footer/footer.tsx';
import { Hero } from '@/features/hero/hero.tsx';
import { Marquee } from '@/features/hero/marquee.tsx';
import { Join } from '@/features/join/join.tsx';
import { Moments } from '@/features/moments/moments.tsx';
import { OnTheDay } from '@/features/on-the-day/on-the-day.tsx';
import { Play } from '@/features/play/play.tsx';
import { Reserve } from '@/features/reserve/reserve.tsx';
import { OurDay } from '@/features/save-the-date/our-day.tsx';
import { SaveTheDate } from '@/features/save-the-date/save-the-date.tsx';
import { AdminLink } from '@/features/site/admin-link.tsx';
import { pageHead } from '@/features/site/page-head.ts';
import { useOffline } from '@/features/site/use-offline.ts';
import { Splash } from '@/features/splash/splash.tsx';
import { Squad } from '@/features/squad/squad.tsx';
import { Story } from '@/features/story/story.tsx';
import { Travel } from '@/features/travel/travel.tsx';
import { Vault } from '@/features/vault/vault.tsx';
import { PhotoViewer } from '@/features/viewer/photo-viewer.tsx';
import { Likely } from '@/features/votes/likely.tsx';
import { Predictions } from '@/features/votes/predictions.tsx';
import { getHome } from '@/server/home.ts';

export const Route = createFileRoute('/_public/')({
  loader: () => getHome(),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { meta, links } = pageHead('/', loaderData);
    const pictureUrl = loaderData.picture.url;
    const event = weddingStructuredData({ ...loaderData, pictureUrl, url: `${siteUrl}/` });
    return { meta: [...meta, { 'script:ld+json': event } as object], links };
  },
  component: Home,
});

function Home() {
  const home = Route.useLoaderData();
  useOffline();
  const appAbout = `opens like an app, with the countdown ${home.vault.length > 0 ? 'and every new memory ' : ''}one tap away.`;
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
        <Vault slots={home.vault} />
        <Story milestones={home.story} quote={home.quote} />
        <Moments moments={home.moments} />
        <Join
          fromOptions={home.fromOptions}
          maxParty={home.maxParty}
          turnstileKey={home.turnstileKey}
        />
        <Travel tabs={home.travel} city={home.city} venue={home.venue} mapUrl={home.mapUrl} />
        <Reserve
          packages={home.asoPackages}
          deadline={home.asoDeadline}
          turnstileKey={home.turnstileKey}
        />
        <Squad members={home.squad} />
        <OnTheDay
          appAbout={appAbout}
          city={home.city}
          stream={home.stream}
          uploadsDay={home.uploadsDay}
        />
        <Faq questions={home.faq} />
        <Play
          quiz={home.quiz}
          perGame={home.perGame}
          puzzle={home.puzzle}
          turnstileKey={home.turnstileKey}
        />
        <Likely
          questions={home.likely}
          names={[home.bride.short, home.groom.short]}
          turnstileKey={home.turnstileKey}
        />
        <Predictions
          predictions={home.predictions}
          revealDay={home.revealDay}
          turnstileKey={home.turnstileKey}
        />
      </main>
      <Footer
        bride={home.bride.short}
        groom={home.groom.short}
        day={home.day}
        hashtag={home.hashtag}
      />
      <AdminLink />
      <PhotoViewer />
    </>
  );
}
