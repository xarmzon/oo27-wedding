import { lazy, Suspense } from 'react';
import type { getHome } from '@/server/home.ts';
import { isNear } from '../site/is-near.ts';
import { Paper } from '../site/paper.tsx';
import type { TravelTabs as Guide } from './travel-tabs.tsx';

type Home = Awaited<ReturnType<typeof getHome>>;
type Props = Pick<Home, 'city' | 'venue' | 'mapUrl'> & { tabs: Home['travel'] };

const SECTION = 'travel';

// The built page already shows the guide. Only switching tabs needs this code.
const TravelTabs: typeof Guide = import.meta.env.SSR
  ? (await import('./travel-tabs.tsx')).TravelTabs
  : (lazy(async () => {
      await isNear(SECTION);
      return { default: (await import('./travel-tabs.tsx')).TravelTabs };
    }) as unknown as typeof Guide);

export function Travel({ tabs, city, venue, mapUrl }: Props) {
  if (tabs.length === 0) return null;
  const town = city.split(',')[0];
  return (
    <Paper id={SECTION} className="px-5.5 pt-14 pb-13 text-center lg:px-10 lg:pt-27 lg:pb-25">
      <div className="mx-auto max-w-lg lg:max-w-225">
        <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">{city}</p>
        <h2 className="mt-1.5 font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
          Getting to {town}
        </h2>
        <p className="mt-2.5 mb-6 text-balance break-words text-[15px] text-muted-foreground leading-normal lg:text-[19px]">
          The Sunshine State is worth the trip. Here’s how to get there and where to stay.{' '}
          {venue ? `We’ll be at ${venue}.` : 'The venue is announced with the invitation.'}
        </p>
        <Suspense
          fallback={
            <p
              role="status"
              className="grid min-h-120 place-items-center rounded-3xl bg-card text-muted-foreground shadow-card"
            >
              Getting the guide…
            </p>
          }
        >
          <TravelTabs tabs={tabs} />
        </Suspense>
        <a
          href={mapUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4.5 inline-flex min-h-13 items-center gap-2 rounded-[14px] border border-onion bg-card px-4.5 font-semibold text-base text-plum outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
        >
          Open {venue ? 'the venue' : town} in Maps <span aria-hidden="true">↗</span>
        </a>
      </div>
    </Paper>
  );
}
