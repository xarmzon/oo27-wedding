import couple from '@design/couple-green.jpg?w=680;1170&format=avif;webp&quality=34&as=picture';
import { isSolved, shuffleTiles, swapTiles } from '@oo27/core/play';
import { Button } from '@oo27/ui/components/button';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { Img } from '../photos/img.tsx';
import { Picture } from '../site/picture.tsx';
import { GameCard, smallButton } from './game-card.tsx';

const SIDE = 3;
const sizes = '(min-width: 1024px) 450px, (min-width: 560px) 480px, 90vw';

type Props = {
  /** Keys of uploaded photos. Without any, the photo of the couple in the design. */
  photos: string[];
  save: (moves: number) => ReactNode;
};

const deal = (n: number) => ({ n, tiles: shuffleTiles(), moves: 0 });

export function Puzzle({ photos, save }: Props) {
  const [{ n, tiles, moves }, setGame] = useState(() => deal(0));
  const [photo, setPhoto] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  const isWon = isSolved(tiles);

  const start = (next: number) => {
    setGame(deal(n + 1));
    setPhoto(next);
    setChosen(null);
    setSaid('');
  };
  const tap = (place: number) => {
    if (isWon) return;
    if (chosen === null || chosen === place) {
      setChosen(chosen === null ? place : null);
      return;
    }
    const next = swapTiles(tiles, chosen, place);
    setGame({ n, tiles: next, moves: moves + 1 });
    setChosen(null);
    const inPlace = next.filter((piece, at) => piece === at).length;
    setSaid(`Swapped. ${inPlace} of ${next.length} pieces are in place.`);
  };

  return (
    <GameCard
      id="play-puzzle"
      kicker="A little wedding fun"
      title="Put us back together"
      text="Tap two pieces to swap them. Rebuild the photo!"
      isWon={isWon}
      className="bg-blush"
    >
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <p className="font-semibold text-[15px] tabular-nums">Moves: {moves}</p>
        {!isWon && (
          <Button variant="outline" className={smallButton} onClick={() => start(photo)}>
            Shuffle
          </Button>
        )}
      </div>
      <ul
        aria-label="Pieces of the photo"
        className={`grid grid-cols-3 overflow-hidden rounded-[18px] shadow-card transition-[gap] duration-300 ${isWon ? 'gap-0' : 'gap-0.75'}`}
      >
        {tiles.map((piece, place) => (
          // The key is the place, not the piece, which keeps the keyboard where it is.
          <li key={place}>
            <button
              type="button"
              aria-label={`Place ${place + 1}: piece ${piece + 1}`}
              aria-pressed={chosen === place}
              aria-disabled={isWon}
              onClick={() => tap(place)}
              className={`relative block aspect-square w-full overflow-hidden bg-onion-50 outline-none ${isWon ? '' : 'cursor-pointer hover:brightness-110'} after:absolute after:inset-0 after:border-plum focus-visible:after:border-4 aria-pressed:after:border-4 aria-pressed:after:border-champagne aria-pressed:after:shadow-[inset_0_0_0_3px_var(--color-plum)]`}
            >
              <Piece photoKey={photos[photo]} piece={piece} />
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {!isWon && said}
      </p>
      {isWon && (
        <div className="mt-4 text-center">
          <p role="status" className="mb-3 text-balance font-semibold text-lg">
            Beautiful! You rebuilt us in {moves} moves.
          </p>
          {save(moves)}
          <Button
            variant="outline"
            className="mt-3 h-13 w-full rounded-[14px] border-onion bg-card font-bold text-base"
            onClick={() => start(photos.length > 1 ? (photo + 1) % photos.length : photo)}
          >
            {photos.length > 1 ? 'Play the next photo' : 'Play again'}
          </Button>
        </div>
      )}
    </GameCard>
  );
}

/** Each piece is the whole photo, moved so that only its own part shows. */
function Piece({ photoKey, piece }: { photoKey: string | undefined; piece: number }) {
  const look = {
    className: 'absolute size-[300%] max-w-none object-cover object-top',
    style: {
      left: `${(piece % SIDE) * -100}%`,
      top: `${Math.floor(piece / SIDE) * -100}%`,
    } satisfies CSSProperties,
    draggable: false,
    sizes,
    alt: '',
  };
  return photoKey ? <Img photoKey={photoKey} {...look} /> : <Picture source={couple} {...look} />;
}
