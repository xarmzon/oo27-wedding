import type { ReactNode } from 'react';
import bouquet from '@/assets/bouquet.webp';
import divider from '@/assets/divider-light.svg';
import logo from '@/assets/oo27-gold.webp';

// The public site loads this file too, so it doesn't use the admin's button component.
const action =
  'inline-flex min-h-12 items-center justify-center rounded-full px-6 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ivory';
export const mainAction = `${action} bg-champagne text-plum hover:bg-champagne/85`;
export const otherAction = `${action} border border-onion/60 text-ivory hover:bg-ivory/10`;

type Props = {
  eyebrow: string;
  title: string;
  /** What happened, and what to do next. */
  text: string;
  /** Shown while developing only. */
  error?: unknown;
  children: ReactNode;
};

/** Every page someone sees when something fails. */
export function ErrorFrame({ eyebrow, title, text, error, children }: Props) {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-plum px-6 py-28 text-center text-ivory">
      <img
        src={bouquet}
        alt=""
        width={520}
        height={520}
        className="pointer-events-none absolute -top-8 -left-10 size-44 md:size-80"
      />
      <img
        src={bouquet}
        alt=""
        width={520}
        height={520}
        className="pointer-events-none absolute -right-10 -bottom-8 size-44 rotate-180 md:size-80"
      />
      <div className="relative grid w-full max-w-lg justify-items-center gap-4">
        <img
          src={logo}
          alt="O & O 2027"
          width={320}
          height={203}
          className="h-auto w-32 brightness-150 md:w-40"
        />
        <img src={divider} alt="" width={300} height={80} className="h-auto w-44" />
        <p className="font-semibold text-[13px] text-champagne uppercase tracking-[0.2em]">
          {eyebrow}
        </p>
        <h1 className="text-balance font-bold text-3xl leading-[1.1] tracking-[-0.03em] md:text-5xl">
          {title}
        </h1>
        <p className="max-w-md text-pretty text-lg text-onion-50">{text}</p>
        <div className="mt-2 grid w-full gap-3 sm:flex sm:justify-center">{children}</div>
        {import.meta.env.DEV && error !== undefined && (
          <pre className="mt-4 max-h-40 w-full overflow-auto rounded-xl bg-black/30 p-4 text-left text-xs">
            {error instanceof Error ? error.stack : String(error)}
          </pre>
        )}
      </div>
    </main>
  );
}
