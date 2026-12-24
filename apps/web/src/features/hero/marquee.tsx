import { Fragment } from 'react';

const COPIES = 6;

/** Decoration: every word in it is written somewhere else on the page. */
export function Marquee({ words }: { words: string[] }) {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden whitespace-nowrap bg-onion py-3 font-bold text-plum text-sm tracking-[0.06em] md:py-4 md:text-lg"
    >
      <div className="flex w-max motion-safe:animate-marquee">
        {Array.from({ length: COPIES }, (_, copy) => (
          <span key={copy} className="whitespace-pre pr-1">
            {words.map((word) => (
              <Fragment key={word}>
                {word} <Star />{' '}
              </Fragment>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Drawn, not typed: Inter has no ✦, and looking for a font that does slows the first paint. */
const Star = () => (
  <span className="inline-block size-[0.8em] bg-current [clip-path:polygon(50%_0,66%_34%,100%_50%,66%_66%,50%_100%,34%_66%,0_50%,34%_34%)]" />
);
