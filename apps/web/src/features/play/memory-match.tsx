import couple from '@design/couple-green.jpg?w=680;1170&format=avif;webp&quality=34&as=picture';
import logo from '@design/oo27-gold.png?w=160;320&format=avif;webp&as=picture';
import { dealCards, formatClock } from '@oo27/core/play';
import { Button } from '@oo27/ui/components/button';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Picture } from '../site/picture.tsx';
import { GameCard, smallButton } from './game-card.tsx';

/** Parts of the couple’s photo, by where their middle is in it. The names are for screen readers. */
const faces = [
  { name: 'Kayode', x: 0.363, y: 0.2 },
  { name: 'Sayo', x: 0.53, y: 0.215 },
  { name: 'The painting', x: 0.74, y: 0.17 },
  { name: 'The purse', x: 0.555, y: 0.565 },
  { name: 'The plants', x: 0.18, y: 0.27 },
  { name: 'The shoes', x: 0.51, y: 0.87 },
];
/** How many times wider the photo is than a card, which is 3 wide and 4 high. */
const ZOOM = 4;
const HIGH = (ZOOM * couple.img.h * 3) / (couple.img.w * 4);

/** How long two different cards stay open. */
const LOOK = 850;

type State = {
  cards: number[];
  /** Open now: none, one, or two that are different. */
  open: number[];
  found: number[];
  moves: number;
  startedAt: number | null;
  seconds: number | null;
};
const deal = (): State => ({
  cards: dealCards(),
  open: [],
  found: [],
  moves: 0,
  startedAt: null,
  seconds: null,
});

export function MemoryMatch({ save }: { save: (seconds: number) => ReactNode }) {
  const [game, setGame] = useState(deal);
  const { cards, open, found, moves, startedAt, seconds } = game;
  const isWon = seconds !== null;
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (open.length < 2) return;
    const timer = setTimeout(() => setGame((now) => ({ ...now, open: [] })), LOOK);
    return () => clearTimeout(timer);
  }, [open]);

  const flip = (card: number) => {
    const face = cards[card] as number;
    if (open.length === 2 || open.includes(card) || found.includes(face)) return;
    last.current = card;
    const now = Date.now();
    const began = startedAt ?? now;
    const [first] = open;
    if (first === undefined) return setGame({ ...game, open: [card], startedAt: began });
    if (cards[first] !== face) {
      return setGame({ ...game, open: [first, card], moves: moves + 1 });
    }
    const all = [...found, face];
    setGame({
      ...game,
      open: [],
      found: all,
      moves: moves + 1,
      seconds: all.length === faces.length ? Math.round((now - began) / 1000) : null,
    });
  };
  const restart = () => {
    last.current = null;
    setGame(deal());
  };

  const latest = last.current === null ? undefined : cards[last.current];
  return (
    <GameCard
      id="play-memory"
      kicker="Memory match"
      title="Find the pairs"
      text="Flip two cards at a time. Beat the clock."
      isWon={isWon}
    >
      <div className="mb-3 flex min-h-11 items-center justify-between gap-2 whitespace-nowrap font-semibold text-sm tabular-nums sm:text-[15px]">
        <p>Moves: {moves}</p>
        <p>
          Time: {isWon ? formatClock(seconds) : <Clock key={startedAt} startedAt={startedAt} />}
        </p>
        <Button
          variant="outline"
          className={`${smallButton} ${isWon ? 'invisible' : ''}`}
          onClick={restart}
        >
          Restart
        </Button>
      </div>
      <ul aria-label="Cards" className="grid grid-cols-4 gap-2">
        {cards.map((face, card) => {
          const isFound = found.includes(face);
          return (
            <li key={card}>
              <Card
                n={card + 1}
                face={face}
                isUp={isFound || open.includes(card)}
                isFound={isFound}
                onFlip={() => flip(card)}
              />
            </li>
          );
        })}
      </ul>
      <p role="status" className="sr-only">
        {!isWon &&
          latest !== undefined &&
          `${faces[latest]?.name}${found.includes(latest) ? ', a pair' : ''}`}
      </p>
      {isWon && (
        <div className="mt-4 text-center">
          <p role="status" className="mb-3 text-balance font-semibold text-lg">
            All pairs found in {formatClock(seconds)} and {moves} moves!
          </p>
          {save(seconds)}
          <Button
            variant="outline"
            className="mt-3 h-13 w-full rounded-[14px] border-onion font-bold text-base"
            onClick={restart}
          >
            Play again
          </Button>
        </div>
      )}
    </GameCard>
  );
}

function Clock({ startedAt }: { startedAt: number | null }) {
  const [now, setNow] = useState(startedAt ?? 0);
  useEffect(() => {
    if (startedAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [startedAt]);
  return formatClock(Math.floor((now - (startedAt ?? 0)) / 1000));
}

type CardProps = {
  n: number;
  face: number;
  isUp: boolean;
  isFound: boolean;
  onFlip: () => void;
};

function Card({ n, face, isUp, isFound, onFlip }: CardProps) {
  const { name, x, y } = faces[face] as (typeof faces)[number];
  const side = 'absolute inset-0 overflow-hidden rounded-xl backface-hidden';
  return (
    <button
      type="button"
      aria-label={`Card ${n}${isUp ? `: ${name}` : ''}${isFound ? ', found' : ''}`}
      aria-disabled={isUp}
      onClick={onFlip}
      className="group block aspect-3/4 w-full rounded-xl outline-none perspective-distant focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 not-aria-disabled:cursor-pointer"
    >
      <span
        className={`relative block size-full transform-3d motion-safe:transition-transform motion-safe:duration-300 ${isUp ? 'rotate-y-180' : ''}`}
      >
        <span className={`${side} flex items-center justify-center bg-plum group-hover:bg-plum/90`}>
          <Picture source={logo} alt="" sizes="70px" className="h-auto w-3/4" />
        </span>
        <span className={`${side} rotate-y-180 bg-onion-50`}>
          <Picture
            source={couple}
            alt=""
            sizes="400px"
            draggable={false}
            className="absolute h-auto max-w-none"
            style={{
              width: `${ZOOM * 100}%`,
              left: `${(0.5 - x * ZOOM) * 100}%`,
              top: `${(0.5 - y * HIGH) * 100}%`,
            }}
          />
          {isFound && <span className="absolute inset-0 rounded-xl border-3 border-champagne" />}
        </span>
      </span>
    </button>
  );
}
