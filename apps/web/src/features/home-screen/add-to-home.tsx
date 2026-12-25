import { lazy, Suspense } from 'react';
import { isNear } from '../site/is-near.ts';
import { useInstall } from './install.ts';
import type { Steps as Guide } from './steps.tsx';

// The built page already has the steps for every phone. This code only picks the right ones.
const Steps: typeof Guide = import.meta.env.SSR
  ? (await import('./steps.tsx')).Steps
  : (lazy(async () => {
      await isNear('on-the-day');
      return { default: (await import('./steps.tsx')).Steps };
    }) as unknown as typeof Guide);

const button =
  'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-plum px-6 font-semibold text-ivory outline-none hover:bg-plum/90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2';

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
