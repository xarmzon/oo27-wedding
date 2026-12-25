import { lazy, Suspense } from 'react';
import { isNear } from '../site/is-near.ts';
import { useInstall } from './install.ts';
import type { Steps as Guide } from './steps.tsx';

// The built page already has the steps for every phone. This code only picks the right ones.
const Steps: typeof Guide = import.meta.env.SSR
  ? (await import('./steps.tsx')).Steps
  : (lazy(async () => {
      await Promise.race([isNear('home-screen'), isNear('on-the-day')]);
      return { default: (await import('./steps.tsx')).Steps };
    }) as unknown as typeof Guide);

const button =
  'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-plum px-6 font-semibold text-ivory outline-none hover:bg-plum/90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2';

/** Hidden once the site runs from the home screen. */
export function HomeScreen() {
  return (
    <section
      id="home-screen"
      className="bg-blush px-5.5 py-13 md:py-24 [@media(display-mode:standalone)]:hidden"
    >
      <div className="mx-auto max-w-lg rounded-3xl bg-card p-6 text-center shadow-card md:p-8">
        <img
          src="/apple-touch-icon.png"
          alt=""
          width={180}
          height={180}
          loading="lazy"
          className="mx-auto size-18 rounded-[18px] shadow-lg shadow-plum/20"
        />
        <p className="mt-4 font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
          Keep us close
        </p>
        <h2 className="mt-1.5 text-balance font-bold text-[1.625rem] leading-tight tracking-[-0.03em] md:text-3xl">
          Add us to your home screen
        </h2>
        <p className="mt-2 mb-5 text-pretty text-[15px] text-muted-foreground leading-normal">
          It opens like an app, with the countdown and every new memory one tap away.
        </p>
        <AddToHome />
      </div>
    </section>
  );
}

/** One tap where the browser can add the site by itself. Everywhere else, the steps. */
export function AddToHome() {
  const { install, isAdded } = useInstall();
  if (isAdded) {
    return (
      <p role="status" className="font-semibold text-plum">
        Added! Look for our rings on your home screen.
      </p>
    );
  }
  if (install) {
    return (
      <button type="button" onClick={install} className={button}>
        Add to home screen
      </button>
    );
  }
  return (
    <details className="group">
      <summary className={`${button} list-none [&::-webkit-details-marker]:hidden`}>
        <span className="group-open:hidden">Show me how</span>
        <span className="hidden group-open:inline">Hide the steps</span>
      </summary>
      <Suspense>
        <Steps />
      </Suspense>
    </details>
  );
}
