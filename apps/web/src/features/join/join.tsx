import spiral from '@design/spiral-pink.svg';
import { Bouquet } from '../site/bouquet.tsx';
import { useLive } from '../site/use-live.ts';
import { JoinCard, SECTION } from './join-card.tsx';

type Props = { fromOptions: string[]; maxParty: number; turnstileKey: string };

export const Join = (props: Props) => (
  <section
    id={SECTION}
    className="relative isolate overflow-hidden bg-plum px-5.5 py-14 text-ivory lg:px-10 lg:pt-27 lg:pb-25"
  >
    <img
      src={spiral}
      alt=""
      width={700}
      height={700}
      loading="lazy"
      className="-top-40 -right-50 -z-10 absolute h-auto w-175 max-w-none opacity-14 motion-safe:animate-slow-spin"
    />
    <div className="mx-auto grid max-w-lg gap-6 lg:max-w-275 lg:grid-cols-[1fr_520px] lg:items-center lg:gap-16">
      <div className="text-center lg:text-left">
        <p className="font-semibold text-[13px] text-champagne uppercase tracking-[0.2em]">
          Before the invitation
        </p>
        <h2 className="mt-1.5 font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
          Will you be there?
        </h2>
        <p className="mt-2.5 text-balance text-[15px] text-onion-50 leading-normal lg:text-[19px]">
          Tell us early so we can plan the food, the seats and the aso-ebi. Takes 20 seconds.
        </p>
        <Going />
        <Bouquet className="relative! mt-6 hidden w-75 opacity-90 fade-edges lg:block" />
      </div>
      <JoinCard {...props} />
    </div>
  </section>
);

function Going() {
  const going = useLive()?.going;
  return (
    <p
      className={`mt-6 flex items-baseline justify-center gap-2.5 text-left lg:justify-start ${going ? '' : 'invisible'}`}
    >
      <span className="whitespace-nowrap font-extrabold text-[clamp(1.75rem,10vw,3.25rem)] text-champagne leading-none tracking-[-0.01em] lg:text-[4rem]">
        {/* Thin spaces keep the dash off the digits. */}
        {going?.replace('–', '\u200A–\u200A') ?? '–'}
      </span>{' '}
      <span className="font-semibold text-onion-50 leading-tight lg:text-[19px]">
        people say
        <br />
        they’ll be there
      </span>
    </p>
  );
}
