import divider from '@design/divider-gold.svg';
import logo from '@design/oo27-plum.png?w=200;400&format=avif;webp&quality=30&as=picture';
import spiral from '@design/spiral-pink.svg';
import { Picture } from '../site/picture.tsx';
import { useLive } from '../site/use-live.ts';
import { Envelope } from './envelope.tsx';

type Person = { full: string; short: string };
type Props = { bride: Person; groom: Person; longDay: string; isoDay: string; city: string };

/** The envelope that shared links open. The bottom of the page stays free for “View admin”. */
export function Invite({ bride, groom, longDay, isoDay, city }: Props) {
  const isInvitation = useLive()?.invitationReleased;
  return (
    <main
      id="invite"
      className="group relative isolate grid min-h-svh place-items-center overflow-clip bg-plum px-5 pt-6 pb-20 text-ivory"
    >
      <h1 className="sr-only">
        A card from {bride.short} & {groom.short}
      </h1>
      <img
        src={spiral}
        alt=""
        width={1000}
        height={1000}
        fetchPriority="low"
        className="absolute top-1/2 left-1/2 -z-10 -mt-[450px] -ml-[450px] size-[900px] max-w-none opacity-45 motion-safe:animate-slow-spin md:-mt-[650px] md:-ml-[650px] md:size-[1300px]"
      />
      <div className="col-start-1 row-start-1 flex w-full flex-col items-center gap-6">
        <Envelope />
        <p className="text-[15px] text-onion-50 motion-safe:duration-500 group-has-target:invisible group-has-target:opacity-0 motion-safe:transition-[opacity,visibility]">
          Tap the seal to open
        </p>
      </div>
      <section
        id="open"
        aria-labelledby="invite-names"
        tabIndex={-1}
        className="invisible col-start-1 scroll-mt-6 row-start-1 flex w-full max-w-90 translate-y-20 flex-col items-center gap-3 rounded-3xl bg-ivory px-5 pt-[min(2rem,4svh)] pb-[min(1.75rem,4svh)] text-center text-ink opacity-0 shadow-[0_24px_50px_rgb(0_0_0/0.35)] outline-none motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(.2,.8,.2,1)] target:visible target:translate-y-0 target:opacity-100 motion-safe:transition-[translate,opacity] motion-safe:target:delay-500"
      >
        <Picture
          source={logo}
          alt={`27, written in our names: ${bride.full} and ${groom.full}`}
          sizes="200px"
          loading="eager"
          fetchPriority="low"
          className="h-auto w-[min(12.5rem,21svh)]"
        />
        <img
          src={divider}
          alt=""
          width={300}
          height={80}
          className="h-auto w-[min(11.25rem,22svh)]"
        />
        <p className="text-balance font-semibold text-[13px] text-muted-foreground uppercase tracking-[0.18em]">
          {isInvitation ? 'You’re invited to the wedding of' : 'Save the date for the wedding of'}
        </p>
        <h2
          id="invite-names"
          className="font-bold text-[clamp(1.625rem,8vw,1.875rem)] leading-[1.15] tracking-[-0.03em]"
        >
          {bride.full} <br />& {groom.full}
        </h2>
        <p className="text-balance text-muted-foreground">
          <time dateTime={isoDay} className="block">
            {longDay}
          </time>
          {city}
        </p>
        <a
          href="/"
          className="mt-2 inline-flex min-h-12 shine items-center rounded-full bg-plum px-6 font-semibold text-[17px] text-ivory outline-none hover:bg-plum/90 focus-visible:ring-3 focus-visible:ring-plum-2 focus-visible:ring-offset-2"
        >
          See our save the date
        </a>
      </section>
    </main>
  );
}
