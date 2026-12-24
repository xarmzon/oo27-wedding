import divider from '@design/divider-gold.svg';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { getHome } from '@/server/home.ts';
import { Img } from '../photos/img.tsx';
import { Bouquet } from '../site/bouquet.tsx';

type Moment = Awaited<ReturnType<typeof getHome>>['moments'][number];

const tilts = [-1.5, 1.2, -0.8, 1.6, -1.2, 0.9];
const corners = [
  '-top-3 -left-3',
  '-right-3 -bottom-3 -scale-100',
  '-top-3 -right-3 -scale-x-100',
  '-bottom-3 -left-3 -scale-y-100',
];

export function Moments({ moments }: { moments: Moment[] }) {
  const strip = useRef<HTMLUListElement>(null);
  const [{ atStart, atEnd }, setPlace] = useState({ atStart: true, atEnd: false });

  const look = () => {
    const list = strip.current;
    if (!list) return;
    const left = list.scrollWidth - list.clientWidth - list.scrollLeft;
    setPlace({ atStart: list.scrollLeft < 8, atEnd: left < 8 });
  };
  useEffect(() => {
    if (!strip.current) return;
    const sizes = new ResizeObserver(look);
    sizes.observe(strip.current);
    return () => sizes.disconnect();
  }, []);
  const turn = (way: 1 | -1) => {
    const list = strip.current;
    list?.scrollBy({ left: way * list.clientWidth * 0.7 });
  };

  if (moments.length === 0) return null;
  const allInView = atStart && atEnd;
  return (
    <section
      id="moments"
      aria-labelledby="moments-title"
      className="relative isolate overflow-hidden bg-blush pt-13 pb-12 lg:pt-27 lg:pb-25"
    >
      <Bouquet className="-right-8 -bottom-8 -z-10 hidden w-[clamp(150px,24vw,360px)] -scale-100 lg:block" />
      <div className="mx-auto flex max-w-280 items-end justify-between gap-4 px-6 lg:px-5.5">
        <div>
          <img
            src={divider}
            alt=""
            width={300}
            height={80}
            loading="lazy"
            className="mb-2.5 -ml-2 h-auto w-45 scroll-bloom lg:w-55"
          />
          <h2
            id="moments-title"
            className="font-bold text-3xl leading-[1.05] tracking-[-0.03em] lg:text-[3.5rem]"
          >
            Moments
          </h2>
          <p
            aria-hidden="true"
            className={`mt-2 text-[15px] text-muted-foreground pointer-fine:hidden ${allInView ? 'invisible' : ''}`}
          >
            Swipe through ›
          </p>
        </div>
        <div className={`hidden gap-2 pointer-fine:flex ${allInView ? 'invisible' : ''}`}>
          <Turn label="Earlier moments" isOver={atStart} onTurn={() => turn(-1)}>
            <ChevronLeft aria-hidden="true" className="size-5" />
          </Turn>
          <Turn label="More moments" isOver={atEnd} onTurn={() => turn(1)}>
            <ChevronRight aria-hidden="true" className="size-5" />
          </Turn>
        </div>
      </div>
      <ul
        ref={strip}
        onScroll={look}
        aria-labelledby="moments-title"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Safari can't scroll it with the arrow keys otherwise
        tabIndex={0}
        className="mt-3 flex snap-x snap-mandatory scroll-px-(--edge) gap-3 overflow-x-auto px-(--edge) pt-3 pb-8 outline-none [--edge:1.5rem] [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:scroll-smooth lg:mt-6 lg:gap-6 lg:[--edge:max(1.375rem,calc(50%-33.625rem))]"
      >
        {moments.map(({ id, caption, imageKey, imageAlt }, index) => (
          <li key={id} className="flex-none snap-start">
            <figure
              style={{ rotate: `${tilts[index % tilts.length]}deg` }}
              className="h-full w-62.5 rounded-2xl bg-card p-2.5 pb-3.5 shadow-[0_10px_24px_rgb(74_26_51/0.12)] lg:w-80 lg:p-3 lg:pb-4.5"
            >
              {imageKey ? (
                <Img
                  photoKey={imageKey}
                  alt={imageAlt}
                  sizes="(min-width: 1024px) 296px, 230px"
                  className="aspect-4/5 w-full rounded-xl bg-onion-50 object-cover"
                />
              ) : (
                <span className="relative block aspect-4/5 overflow-hidden rounded-xl bg-onion-50">
                  <Bouquet className={`w-4/5 ${corners[index % corners.length]}`} sizes="256px" />
                </span>
              )}
              <figcaption className="mt-2.5 break-words text-center text-muted-foreground text-sm lg:mt-3.5 lg:text-base">
                {caption}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}

type TurnProps = {
  label: string;
  isOver: boolean;
  onTurn: () => void;
  children: ReactNode;
};

/** Not `disabled` at the end of the strip: that would drop the keyboard's place on the page. */
const Turn = ({ label, isOver, onTurn, children }: TurnProps) => (
  <button
    type="button"
    aria-label={label}
    aria-disabled={isOver}
    onClick={onTurn}
    className="grid size-12 place-items-center rounded-full border border-onion bg-ivory text-plum outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring aria-disabled:cursor-default aria-disabled:opacity-40"
  >
    {children}
  </button>
);
