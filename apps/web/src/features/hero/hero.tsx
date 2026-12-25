import couple from '@design/couple-green.jpg?w=680;1170&format=avif;webp&quality=34&as=picture';
import logo from '@design/oo27-gold.png?w=640;1250&format=avif;webp&as=picture';
import spiral from '@design/spiral-pink.svg';
import type { Photo } from '@oo27/core/photos';
import { ChevronDown } from 'lucide-react';
import divider from '@/assets/divider-light.svg';
import { Img } from '../photos/img.tsx';
import { mainAction } from '../site/action.ts';
import { Bouquet } from '../site/bouquet.tsx';
import { Picture, preloadPicture } from '../site/picture.tsx';
import { Zoom } from '../viewer/zoom.tsx';
import { Petals } from './petals.tsx';

type Person = { full: string; short: string };
type Props = {
  bride: Person;
  groom: Person;
  longDay: string;
  isoDay: string;
  city: string;
  /** The couple's own photo from the admin. Until there is one, the design's photo stands in. */
  photo: Photo | null;
  story: unknown[];
};

const photoProps = {
  sizes: '(min-width: 1200px) 1120px, (min-width: 768px) 94vw, min(360px, 100vw - 48px)',
  loading: 'eager',
  fetchPriority: 'high',
  className: 'size-full object-cover object-[50%_8%] md:object-[50%_20%]',
} as const;

/** Phones start with the photo in an arch. Wider screens start with the names, and the photo is wide. */
export function Hero({ bride, groom, longDay, isoDay, city, photo, story }: Props) {
  if (!photo) preloadPicture(couple, photoProps.sizes);
  // One string is one piece of text. In several pieces, each moves when Inter replaces the stand-in.
  const shortNames = `${bride.short} & ${groom.short}.`;
  return (
    <section
      id="top"
      className="relative isolate flex min-h-[calc(100svh-2.75rem)] flex-col items-center justify-center overflow-hidden bg-plum px-6 pt-14 pb-5 text-center text-ivory md:px-6 md:py-24"
    >
      <Petals />
      {/* It fades in after the photo, so the browser times the page by the photo and not by this. */}
      <div className="pointer-events-none absolute top-10 left-1/2 -z-10 -ml-[450px] size-[900px] opacity-45 motion-safe:animate-fade-in md:top-60 md:-ml-[650px] md:size-[1300px]">
        <img
          src={spiral}
          alt=""
          width={1000}
          height={1000}
          fetchPriority="low"
          className="size-full motion-safe:animate-slow-spin"
        />
      </div>
      <Bouquet
        eager
        className="-top-6 -left-8 -z-10 hidden w-[25vw] max-w-95 scroll-drift md:block"
      />
      <Bouquet
        eager
        className="-top-6 -right-8 -z-10 hidden w-[21vw] max-w-80 -scale-x-100 md:block"
      />

      <div className="relative w-full max-w-90 md:order-last md:mt-18 md:max-w-280">
        {/* Behind the photo, so a flower can never cover a face. */}
        <div className="md:hidden">
          <Bouquet eager className="-top-[3vw] -left-[7vw] w-[46vw] max-w-52 fade-edges" />
          <Bouquet
            eager
            className="-top-[3vw] -right-[7vw] w-[46vw] max-w-52 -scale-x-100 fade-edges"
          />
        </div>
        <div className="relative h-[min(500px,56svh)] min-h-80 overflow-hidden rounded-t-[200px] rounded-b-[22px] bg-plum-2/40 shadow-[0_0_0_1px_var(--color-onion-50),0_0_0_8px_var(--color-plum),0_0_0_9px_rgb(243_227_234/0.5)] md:aspect-video md:h-auto md:rounded-[28px] md:shadow-none">
          <Zoom title={`${bride.short} & ${groom.short}`} text={longDay} className="size-full">
            {photo ? (
              <Img photoKey={photo.key} alt={photo.alt} {...photoProps} />
            ) : (
              <Picture
                source={couple}
                alt={`${bride.full} and ${groom.full} in matching green`}
                {...photoProps}
              />
            )}
          </Zoom>
        </div>
        <div className="md:hidden">
          <Bouquet
            eager
            className="-bottom-8 -left-[9vw] w-[34vw] max-w-35 -scale-y-100 fade-edges"
          />
          <Bouquet
            eager
            className="-right-[9vw] -bottom-8 w-[34vw] max-w-35 -scale-100 fade-edges"
          />
        </div>
      </div>

      <img
        src={divider}
        alt=""
        width={300}
        height={80}
        loading="lazy"
        className="scroll-bloom hidden h-auto w-60 md:block"
      />
      <p className="mt-9 mb-1.5 text-balance font-semibold text-[clamp(0.6875rem,3.2vw,0.8125rem)] text-onion-50 uppercase max-md:font-display tracking-[0.14em] min-[360px]:tracking-[0.18em] md:mt-2.5 md:mb-3.5 md:text-xl md:normal-case md:tracking-normal">
        Save the date<span className="md:hidden"> for the wedding of</span>
      </p>
      <h1 className="font-bold text-[clamp(1.875rem,9.2vw,2.25rem)] leading-[1.1] tracking-[-0.035em] md:text-[clamp(4.75rem,10vw,7.5rem)] md:font-display md:leading-none md:tracking-[-0.045em]">
        <span className="md:hidden">
          {bride.full} <br />& {groom.full}
        </span>
        <span className="hidden md:inline">{shortNames}</span>
      </h1>
      <p className="mt-5 hidden max-w-170 text-balance font-semibold text-[28px] text-onion-50 leading-tight tracking-[-0.02em] motion-safe:animate-rise-in md:block">
        {bride.full} & {groom.full} are getting married.
      </p>
      <Picture
        source={logo}
        alt={`27, written in our names: ${bride.full} and ${groom.full}`}
        sizes="920px"
        className="mt-11 hidden h-auto w-full max-w-230 md:block"
      />
      <p className="mt-4 text-balance text-onion-50 md:mt-7 md:text-xl">
        <time dateTime={isoDay}>{longDay}</time>&nbsp;· {city}
      </p>
      <a
        href="#date"
        className="mt-2 grid min-h-11 place-items-center rounded-lg px-4 text-onion-50 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ivory md:hidden"
      >
        Scroll down
        <ChevronDown aria-hidden="true" className="size-5" />
      </a>
      <div className="mt-8 hidden items-center gap-6 md:flex">
        <a href="#save-the-date" className={`${mainAction} shine text-[17px]`}>
          See the date
        </a>
        {story.length > 0 && (
          <a
            href="#story"
            className="inline-flex min-h-12 items-center rounded-lg px-2 text-[17px] text-onion-50 outline-none hover:text-ivory focus-visible:ring-3 focus-visible:ring-ivory"
          >
            Our story<span aria-hidden="true">&nbsp;›</span>
          </a>
        )}
      </div>
    </section>
  );
}
