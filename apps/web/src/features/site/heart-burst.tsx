import type { CSSProperties } from 'react';

const COUNT = 14;
const colours = ['var(--color-onion)', 'var(--color-champagne)', 'var(--color-plum-2)'];

const hearts = Array.from({ length: COUNT }, (_, index) => {
  const angle = (index / COUNT) * 2 * Math.PI;
  const distance = index % 2 ? 150 : 95;
  return {
    '--dx': `${Math.round(Math.cos(angle) * distance)}px`,
    '--dy': `${Math.round(Math.sin(angle) * distance - 30)}px`,
    '--turn': `${(index % 5) * 18 - 36}deg`,
    fill: colours[index % colours.length],
  } as CSSProperties;
});

/** Flies out once from the middle of its parent, which must be `relative`. */
export const HeartBurst = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-20 motion-reduce:hidden"
  >
    {hearts.map((style) => (
      <svg
        key={`${style['--dx' as never]}${style['--dy' as never]}`}
        viewBox="0 0 24 22"
        style={style}
        className="absolute top-1/2 left-1/2 -mt-2.5 -ml-2.5 size-5 animate-burst"
      >
        <title>Heart</title>
        <path d="M12 21S2 14.6 2 7.7A5.4 5.4 0 0 1 12 4.9a5.4 5.4 0 0 1 10 2.8C22 14.6 12 21 12 21z" />
      </svg>
    ))}
  </span>
);
