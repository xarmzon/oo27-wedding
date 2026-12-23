import { countdown } from '@oo27/core/countdown';
import { useSyncExternalStore } from 'react';
import { useLive } from '../site/use-live.ts';

function everySecond(tick: () => void) {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
}
const thisSecond = () => Math.floor(Date.now() / 1000) * 1000;

const units = ['days', 'hours', 'minutes', 'seconds'] as const;

export function Countdown({ weddingAt }: { weddingAt: string }) {
  // The page is built long before it is read, so only the browser knows what is left.
  const now = useSyncExternalStore(everySecond, thisSecond, () => null);
  const left = now === null ? null : countdown(weddingAt, now);
  const going = useLive()?.going ?? 0;
  const percent = left?.percent ?? 0;
  return (
    <section id="countdown" className="bg-card px-5.5 py-13 text-center md:py-28">
      <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
        Official countdown
      </p>
      <h2 className="mt-1.5 mb-5.5 text-balance font-bold text-3xl leading-[1.1] tracking-[-0.03em] md:mb-9 md:text-5xl">
        {left?.hasBegun ? 'We said “I do”' : 'Until we say “I do”'}
      </h2>
      <div className="mx-auto max-w-lg md:max-w-2xl">
        <div
          role="timer"
          aria-label="Countdown to the wedding"
          className="grid grid-cols-4 gap-2 md:gap-4"
        >
          {units.map((unit) => (
            <div
              key={unit}
              className="rounded-[18px] bg-plum px-1 pt-4 pb-3 text-ivory shadow-lg shadow-plum/20 last:motion-safe:animate-tick md:rounded-3xl md:pt-7 md:pb-5"
            >
              <span className="block font-bold text-[clamp(1.5rem,8vw,2rem)] tabular-nums leading-none tracking-[-0.04em] md:text-[3.5rem]">
                {left?.[unit] ?? '–'}
              </span>{' '}
              <span className="mt-1.5 block text-onion-50 text-xs md:mt-2 md:text-sm">{unit}</span>
            </div>
          ))}
        </div>
        <div className="mt-6.5 mb-2 flex justify-between font-semibold text-[13px] text-muted-foreground md:mt-9 md:text-sm">
          <span>Save the date</span>
          <span>Forever</span>
        </div>
        <div
          role="progressbar"
          aria-label="Journey to the wedding"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 overflow-hidden rounded-full bg-onion-50"
        >
          <div className="h-full rounded-full bg-onion" style={{ width: `${percent}%` }} />
        </div>
        <p
          className={`mt-2.5 text-[15px] text-muted-foreground md:text-base ${left ? '' : 'invisible'}`}
        >
          We’re <strong className="text-plum">{percent}%</strong> of the way to forever.
        </p>
        <p className="mt-5 min-h-6 font-semibold text-plum">
          {going > 0 &&
            `${going.toLocaleString('en-GB')} ${going === 1 ? 'person is' : 'people are'} coming so far`}
        </p>
      </div>
    </section>
  );
}
