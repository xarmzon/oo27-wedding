import spiral from '@design/spiral-pink.svg';
import { type PointerEvent, useState } from 'react';

/** How many small movements clear a tile. */
const RUBS = 18;

type Props = { label: string; value: string; onReveal: () => void };

/** Rub it or tap it. */
export function RevealTile({ label, value, onReveal }: Props) {
  const [rubs, setRubs] = useState(0);
  const open = rubs >= RUBS;

  function rubTo(next: number) {
    if (open) return;
    setRubs(next);
    if (next >= RUBS) onReveal();
  }
  function rub(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.buttons > 0) rubTo(rubs + 1);
  }

  return (
    <div className="grid justify-items-center gap-2">
      <button
        type="button"
        onPointerMove={rub}
        onClick={() => rubTo(RUBS)}
        className="relative grid aspect-square w-full cursor-grab touch-pan-y select-none place-items-center overflow-hidden rounded-[18px] border border-border bg-card outline-none focus-visible:ring-3 focus-visible:ring-ring data-[open=true]:cursor-default"
        data-open={open}
      >
        <span className="sr-only">{open ? `${label}: ` : `Reveal the ${label.toLowerCase()}`}</span>
        <span
          aria-hidden={!open}
          className="font-bold text-[clamp(1.375rem,7vw,1.625rem)] text-plum tracking-[-0.03em] md:text-5xl"
        >
          {value}
        </span>
        <span
          className="absolute inset-0 bg-onion transition-opacity duration-250 motion-safe:animate-nudge data-[open=true]:animate-none"
          data-open={open}
          style={{ opacity: Math.max(0, 1 - rubs / RUBS) }}
        >
          <img
            src={spiral}
            alt=""
            width={1000}
            height={1000}
            loading="lazy"
            draggable={false}
            className="absolute -top-2/5 -left-2/5 size-[180%] max-w-none"
          />
        </span>
      </button>
      <span
        aria-hidden="true"
        className="font-semibold text-muted-foreground text-xs uppercase tracking-[0.16em]"
      >
        {label}
      </span>
    </div>
  );
}
