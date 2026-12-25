import { Camera, Lock, type LucideIcon, Smartphone, Video } from 'lucide-react';
import type { ReactNode } from 'react';
import type { getHome } from '@/server/home.ts';
import { AddToHome } from '../home-screen/home-screen.tsx';
import { mainAction } from '../site/action.ts';
import { useStream } from '../site/use-live.ts';

type Home = Awaited<ReturnType<typeof getHome>>;
type Props = { city: string; stream: Home['stream']; uploadsDay: Home['uploadsDay'] };

export function OnTheDay({ city, stream, uploadsDay }: Props) {
  return (
    <section
      id="on-the-day"
      className="bg-ivory px-5.5 py-14 text-center lg:px-10 lg:pt-27 lg:pb-25"
    >
      <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">On the day</p>
      <h2 className="mt-1.5 text-balance font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
        Near or far, you’re part of it
      </h2>
      <p className="mx-auto mt-2.5 mb-6 max-w-lg text-balance text-[15px] text-muted-foreground leading-normal lg:max-w-none lg:text-[19px]">
        A live stream for those who can’t travel, and one place for everyone’s photos after.
      </p>
      <div className="mx-auto grid max-w-lg gap-3 text-left lg:max-w-275 lg:auto-cols-fr lg:grid-flow-col lg:gap-4 lg:has-[details[open]]:items-start">
        <Stream {...stream} city={city.split(',')[0] ?? city} />
        <Card icon={Camera} label="After the party" title="Share your photos">
          <Text>
            Scan the code at the venue, or come back here after the ceremony to add your photos.
          </Text>
          <p className="flex min-h-12 items-center gap-2 font-semibold text-plum">
            <Lock aria-hidden="true" className="size-5" />
            Opens on {uploadsDay}
          </p>
        </Card>
        <Card
          icon={Smartphone}
          label="Keep us close"
          title="Add to home screen"
          className="[@media(display-mode:standalone)]:hidden"
        >
          <Text>Opens like an app, with the countdown and every new memory one tap away.</Text>
          <AddToHome />
        </Card>
      </div>
    </section>
  );
}

function Stream({ city, opensAt, day, googleUrl }: Home['stream'] & { city: string }) {
  const live = useStream(opensAt);
  const url = live?.isOpen ? live.url : null;
  return (
    <Card icon={Video} label="Can’t make it?" title="Watch it live" isDark>
      <Text>
        {url ? (
          `We’re live from ${city}. Grab a seat wherever you are.`
        ) : (
          <>
            The link appears right here on <span className="whitespace-nowrap">{day}</span>. We can
            put a reminder in your calendar.
          </>
        )}
      </Text>
      {url ? (
        <a href={url} target="_blank" rel="noopener" className={mainAction}>
          Watch now
        </a>
      ) : (
        <div className="grid justify-items-center">
          <a href="/live-stream.ics" className={`${mainAction} w-full`}>
            Remind me on the day
          </a>
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener"
            className="-mb-2.5 inline-flex min-h-11 items-center rounded-lg px-3 text-[15px] underline underline-offset-4 outline-none hover:text-ivory focus-visible:ring-3 focus-visible:ring-ivory"
          >
            Use Google Calendar instead
          </a>
        </div>
      )}
    </Card>
  );
}

type CardProps = {
  icon: LucideIcon;
  label: string;
  title: string;
  isDark?: boolean;
  className?: string;
  children: ReactNode;
};

const Card = ({ icon: Icon, label, title, isDark, className = '', children }: CardProps) => (
  <div
    className={`flex flex-col gap-2.5 rounded-3xl p-5 shadow-card ${isDark ? 'bg-plum text-onion-50' : 'bg-card text-muted-foreground'} ${className}`}
  >
    <span
      className={`grid size-12 place-items-center rounded-[14px] text-plum ${isDark ? 'bg-champagne' : 'bg-onion-50'}`}
    >
      <Icon aria-hidden="true" />
    </span>
    <p
      className={`font-semibold text-xs uppercase tracking-[0.14em] ${isDark ? 'text-champagne' : 'text-plum-2'}`}
    >
      {label}
    </p>
    <h3
      className={`font-bold text-[1.375rem] leading-tight tracking-[-0.02em] ${isDark ? 'text-ivory' : 'text-foreground'}`}
    >
      {title}
    </h3>
    {children}
  </div>
);

const Text = ({ children }: { children: ReactNode }) => (
  <p className="mb-1.5 text-pretty text-[15px] leading-normal lg:min-h-[3lh] xl:min-h-[2lh]">
    {children}
  </p>
);
