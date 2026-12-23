import divider from '@design/divider-gold.svg';
import { useState } from 'react';
import { HeartBurst } from '../site/heart-burst.tsx';
import { Paper } from '../site/paper.tsx';

import { RevealTile } from './reveal-tile.tsx';

export function OurDay({ day }: { day: string }) {
  const [date = '', month = '', year = ''] = day.split(' ');
  const [found, setFound] = useState(0);
  const tiles = [
    { label: 'Day', value: date },
    { label: 'Month', value: month.slice(0, 3).toUpperCase() },
    { label: 'Year', value: year },
  ];
  const done = found === tiles.length;
  return (
    <Paper id="date" className="px-6 py-13 text-center md:py-28">
      <img
        src={divider}
        alt=""
        width={300}
        height={80}
        loading="lazy"
        className="mx-auto mb-3.5 scroll-bloom h-auto w-50"
      />
      <h2 className="font-bold text-3xl leading-[1.1] tracking-[-0.03em] md:text-5xl">Our day</h2>
      <p aria-live="polite" className="mt-2 mb-5.5 text-muted-foreground md:mb-9 md:text-lg">
        {done ? `See you on ${day}!` : 'Rub or tap each tile to reveal the date'}
      </p>
      <div className="relative mx-auto grid max-w-lg grid-cols-3 gap-3 md:max-w-2xl md:gap-6">
        {tiles.map((tile) => (
          <RevealTile key={tile.label} {...tile} onReveal={() => setFound((count) => count + 1)} />
        ))}
        {done && <HeartBurst />}
      </div>
    </Paper>
  );
}
