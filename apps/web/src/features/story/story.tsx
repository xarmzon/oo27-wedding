import divider from '@design/divider-gold.svg';
import type { getHome } from '@/server/home.ts';
import { Img } from '../photos/img.tsx';
import { Bouquet } from '../site/bouquet.tsx';
import { Paper } from '../site/paper.tsx';
import { Zoom } from '../viewer/zoom.tsx';
import { type Span, storySpans } from './spans.ts';

type Milestone = Awaited<ReturnType<typeof getHome>>['story'][number];

/** In the grid, the quote comes after this many milestones. */
const BEFORE_QUOTE = 4;

const columns: Record<Span, string> = {
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  12: 'lg:col-span-12',
};
/** At least this tall. A photo grows to fill a card that is as tall as the longer one beside it. */
const shapes: Record<Span, string> = {
  4: 'lg:aspect-4/3',
  5: 'lg:aspect-4/5',
  6: 'lg:aspect-square',
  7: 'lg:aspect-16/10',
  12: 'lg:aspect-2/1',
};

const sentences = (quote: string) => quote.match(/[^.!?]+[.!?]*\s*/g) ?? [quote];

/** A timeline up to tablets, and a grid of cards on wider screens. */
export function Story({ milestones, quote }: { milestones: Milestone[]; quote: string }) {
  if (milestones.length === 0) return null;
  const quoteAt = quote ? Math.min(BEFORE_QUOTE, milestones.length) : Number.POSITIVE_INFINITY;
  const spans = storySpans(milestones.length + (quote ? 1 : 0));
  return (
    <Paper
      id="story"
      className="isolate overflow-hidden px-6 pt-14 pb-12 lg:px-5.5 lg:pt-30 lg:pb-25"
    >
      <Bouquet className="top-0 -right-10 -z-10 w-42 -scale-x-100 fade-edges lg:hidden" />
      <div className="mx-auto max-w-xl lg:max-w-270">
        <img
          src={divider}
          alt=""
          width={300}
          height={80}
          loading="lazy"
          className="mb-2.5 -ml-2 scroll-bloom hidden h-auto w-55 lg:block"
        />
        <h2 className="font-bold text-3xl leading-[1.05] tracking-[-0.03em] lg:text-[3.5rem]">
          Our love story
        </h2>
        <p className="mt-2 mb-7.5 max-w-160 text-muted-foreground leading-normal lg:mt-3.5 lg:mb-11 lg:font-semibold lg:text-2xl lg:leading-tight lg:tracking-[-0.02em]">
          It started at a night class, with a question he was too busy to answer.
        </p>
        <div className="lg:grid lg:grid-cols-12 lg:gap-5">
          <ol className="relative grid gap-9 before:absolute before:inset-y-6.5 before:left-6.25 before:w-0.5 before:origin-top before:scroll-draw before:bg-onion lg:contents lg:before:hidden">
            {milestones.map((milestone, index) => {
              const cell = index < quoteAt ? index : index + 1;
              return (
                <Card key={milestone.id} {...milestone} cell={cell} span={spans[cell] ?? 12} />
              );
            })}
          </ol>
          {quote && (
            <figure
              className={`mt-11 grid scroll-rise content-between gap-6 rounded-[28px] bg-plum p-8 text-ivory lg:mt-0 lg:p-10 ${columns[spans[quoteAt] ?? 12]}`}
              style={{ order: quoteAt }}
            >
              {/* Apple's font puts the accent beside the ẹ. Arial puts it on top. */}
              <figcaption
                lang="yo"
                className="font-[Arial,sans-serif] font-semibold text-[17px] text-onion-50"
              >
                Ìfẹ́ wa
              </figcaption>
              <blockquote className="text-balance break-words font-bold text-[2rem] leading-[1.08] tracking-[-0.035em] lg:text-[2.75rem]">
                {sentences(quote).map((sentence) => (
                  <span key={sentence} className="block">
                    {sentence}
                  </span>
                ))}
              </blockquote>
            </figure>
          )}
        </div>
      </div>
    </Paper>
  );
}

type CardProps = Milestone & { cell: number; span: Span };

function Card({ eyebrow, title, text, imageKey, imageAlt, cell, span }: CardProps) {
  return (
    <li
      style={{ order: cell }}
      className={`relative min-w-0 scroll-rise pl-17.5 lg:isolate lg:flex lg:flex-col lg:overflow-hidden lg:rounded-[28px] lg:bg-blush lg:p-10 ${columns[span]}`}
    >
      <span
        aria-hidden="true"
        className="absolute top-0 left-0 size-13 overflow-hidden rounded-full border border-onion bg-blush lg:hidden"
      >
        <img
          src={divider}
          alt=""
          width={300}
          height={80}
          loading="lazy"
          className="absolute top-1/2 left-1/2 h-auto w-50 max-w-none -translate-1/2 [clip-path:inset(0_41%)]"
        />
      </span>
      <p className="pt-1 font-semibold text-[15px] text-plum-2 lg:pt-0 lg:text-[17px]">{eyebrow}</p>
      <h3 className="mt-0.5 break-words font-bold text-[1.375rem] leading-tight tracking-[-0.02em] lg:mt-2.5 lg:text-[2rem] lg:leading-[1.1] lg:tracking-[-0.03em]">
        {title}
      </h3>
      <p className="mt-1.5 whitespace-pre-line break-words text-[15px] text-muted-foreground leading-normal lg:mt-2.5 lg:text-[17px]">
        {text}
      </p>
      {imageKey ? (
        <Zoom
          title={title}
          text={eyebrow}
          className={`mt-3.5 block w-full rounded-[18px] lg:relative lg:mt-5 lg:grow ${shapes[span]}`}
        >
          <Img
            photoKey={imageKey}
            alt={imageAlt}
            sizes="(min-width: 1024px) 45vw, (min-width: 640px) 506px, 75vw"
            className="aspect-4/3 w-full rounded-[18px] bg-onion-50 object-cover object-[50%_25%] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
          />
        </Zoom>
      ) : (
        <>
          <Bouquet className="-right-5 -bottom-5 -z-10 hidden w-40 -scale-100 opacity-60 lg:block" />
          <span aria-hidden="true" className="hidden h-24 lg:block" />
        </>
      )}
    </li>
  );
}
