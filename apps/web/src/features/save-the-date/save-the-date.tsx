import couple from '@design/couple-green.jpg?w=680;1170&format=avif;webp&quality=34&as=picture';
import type { Photo } from '@oo27/core/photos';
import divider from '@/assets/divider-light.svg';
import { Img } from '../photos/img.tsx';
import { mainAction } from '../site/action.ts';
import { Bouquet } from '../site/bouquet.tsx';
import { Picture } from '../site/picture.tsx';
import { useLive } from '../site/use-live.ts';
import { Month } from './month.tsx';

type Props = {
  bride: { full: string };
  groom: { full: string };
  day: string;
  isoDay: string;
  city: string;
  hashtag: string;
  googleUrl: string;
  photo: Photo | null;
};

const background = {
  // Phones share the hero's file: the plum tint hides the difference.
  sizes: '(min-width: 768px) 100vw, min(360px, 100vw - 48px)',
  className: 'absolute inset-0 -z-20 size-full object-cover object-[50%_12%]',
} as const;

export function SaveTheDate({ bride, groom, day, isoDay, city, hashtag, googleUrl, photo }: Props) {
  const invitationReleased = useLive()?.invitationReleased;
  return (
    <section
      id="save-the-date"
      className="relative isolate overflow-hidden bg-plum px-5.5 pt-16 pb-28 text-center text-ivory md:py-30"
    >
      {photo ? (
        <Img photoKey={photo.key} alt="" {...background} />
      ) : (
        <Picture source={couple} alt="" {...background} />
      )}
      <div className="absolute inset-0 -z-10 bg-plum/80" />
      <Bouquet className="-top-6 -left-8 -z-10 w-[clamp(9.5rem,24vw,22.5rem)]" />
      <Bouquet className="-right-8 -bottom-6 -z-10 w-[clamp(9.5rem,24vw,22.5rem)] -scale-100" />

      <h2 className="font-extrabold text-[4rem] uppercase leading-[0.92] tracking-[-0.05em] md:text-[8rem]">
        Save{' '}
        <span className="mt-2.5 mb-2 block pl-[0.4em] font-semibold text-[1.625rem] leading-none tracking-[0.4em] md:text-[2.75rem]">
          the
        </span>{' '}
        Date
      </h2>
      <img
        src={divider}
        alt=""
        width={300}
        height={80}
        loading="lazy"
        className="mx-auto mt-4.5 mb-1.5 scroll-bloom h-auto w-50"
      />
      <p className="text-balance font-bold text-[1.375rem] leading-tight tracking-[-0.02em] md:text-[2.125rem]">
        {bride.full} & {groom.full}
      </p>
      <p className="mt-3 font-semibold text-[1.375rem] text-champagne uppercase tracking-[0.1em] md:text-3xl">
        <time dateTime={isoDay}>{day}</time>
      </p>
      <p className="mt-1.5 text-[17px] text-onion-50">{city}</p>

      <Month isoDay={isoDay} title={day.split(' ').slice(1).join(' ')} />

      <a href="/save-the-date.ics" className={`${mainAction} mt-6.5 shine px-8 text-[17px]`}>
        Add to calendar
      </a>
      <p className="mt-1">
        <a
          href={googleUrl}
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-11 items-center rounded-lg px-3 text-[15px] text-onion-50 underline underline-offset-4 outline-none hover:text-ivory focus-visible:ring-3 focus-visible:ring-ivory"
        >
          Use Google Calendar instead
        </a>
      </p>
      <p className="mt-3 text-balance font-semibold text-[13px] text-onion-50 uppercase tracking-[0.2em]">
        {invitationReleased ? (
          <a
            href="/invite"
            className="inline-flex min-h-11 items-center rounded-lg px-3 underline underline-offset-4 outline-none hover:text-ivory focus-visible:ring-3 focus-visible:ring-ivory"
          >
            Our invitations are out
          </a>
        ) : (
          'Formal invitation to follow'
        )}
      </p>
      <p className="mt-2 font-semibold text-[15px] text-champagne">{hashtag}</p>
    </section>
  );
}
