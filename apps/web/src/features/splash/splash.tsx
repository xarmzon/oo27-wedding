import logo from '@design/oo27-gold.png?w=480;960&format=avif;webp&quality=20&as=picture';
import spiral from '@design/spiral-pink.svg';
import { Picture } from '../site/picture.tsx';

type Props = { names: string; isoDay: string };

/** Lies over the page on a first visit. The page below loads as always. `SplashScript` decides if it shows. */
export function Splash({ names, isoDay }: Props) {
  return (
    <div
      id="splash"
      className="fixed inset-x-0 top-0 z-60 hidden h-lvh animate-splash flex-col items-center justify-center gap-4 overflow-hidden bg-plum px-6 text-center in-data-splash:flex"
    >
      <img
        src={spiral}
        alt=""
        width={1000}
        height={1000}
        loading="lazy"
        fetchPriority="low"
        className="absolute top-1/2 left-1/2 -mt-[550px] -ml-[550px] size-[1100px] max-w-none animate-splash-spiral"
      />
      <Picture
        source={logo}
        alt=""
        // Smaller than it is, so phones take the 30 KB file. A larger one would come after the splash.
        sizes="(min-width: 744px) 640px, 160px"
        fetchPriority="low"
        className="relative h-auto w-[min(640px,86vw)] animate-splash-logo"
      />
      <p
        aria-hidden="true"
        className="relative animate-splash-words text-balance font-bold text-[22px] text-ivory leading-tight tracking-[-0.02em]"
      >
        {names}
      </p>
      <p
        aria-hidden="true"
        className="relative animate-splash-words font-semibold text-champagne text-sm tracking-[0.3em] [animation-delay:0.5s]"
      >
        {isoDay.split('-').reverse().join(' · ')}
      </p>
      <button
        type="button"
        className="absolute bottom-[calc(100lvh-100svh+1.75rem)] min-h-11 rounded-full bg-white/10 px-5 text-onion-50 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ivory"
      >
        Skip
      </button>
    </div>
  );
}
