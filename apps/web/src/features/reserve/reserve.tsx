import { lazy, Suspense } from 'react';
import type { getHome } from '@/server/home.ts';
import { Bouquet } from '../site/bouquet.tsx';
import { isNear } from '../site/is-near.ts';
import { useLive } from '../site/use-live.ts';
import type { ReserveCard as Card } from './reserve-card.tsx';

type Home = Awaited<ReturnType<typeof getHome>>;
type Props = {
  packages: Home['asoPackages'];
  deadline: Home['asoDeadline'];
  turnstileKey: string;
};

const SECTION = 'aso-ebi';

// The built page already shows the form. Its code is heavy, so it only loads when it's needed.
const ReserveCard: typeof Card = import.meta.env.SSR
  ? (await import('./reserve-card.tsx')).ReserveCard
  : (lazy(async () => {
      await isNear(SECTION);
      return { default: (await import('./reserve-card.tsx')).ReserveCard };
    }) as unknown as typeof Card);

export function Reserve({ packages, deadline, turnstileKey }: Props) {
  const isOpen = useLive()?.asoEbi.isOpen ?? true;
  if (packages.length === 0) return null;
  return (
    <section
      id={SECTION}
      className="relative isolate overflow-hidden bg-blush px-5.5 py-14 text-center lg:px-10 lg:pt-27 lg:pb-25"
    >
      <Bouquet className="-bottom-10 -left-10 -z-10 w-42 -scale-y-100 opacity-80 fade-edges lg:w-80" />
      <div className="mx-auto max-w-lg lg:max-w-250">
        <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
          Dress the part
        </p>
        <h2 className="mt-1.5 font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
          Aso-ebi
        </h2>
        <p className="mt-2.5 mb-6 text-balance text-[15px] text-muted-foreground leading-normal lg:text-[19px]">
          Plum, onion pink and champagne gold.{' '}
          {isOpen ? 'Reserve yours early' : 'Orders are now closed'}
          {deadline && isOpen && (
            <>
              : orders close <strong className="whitespace-nowrap text-plum">{deadline}</strong>
            </>
          )}
          .
        </p>
        <div className="rounded-3xl bg-card px-4.5 py-5.5 text-left shadow-card">
          <Suspense
            fallback={
              <p role="status" className="grid min-h-120 place-items-center text-muted-foreground">
                Getting the form…
              </p>
            }
          >
            <ReserveCard packages={packages} turnstileKey={turnstileKey} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
