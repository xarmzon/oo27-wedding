import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@oo27/ui/components/dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/** How far a finger pulls a photo down to close it. */
const PULL = 110;

const round =
  'grid size-12 cursor-pointer place-items-center rounded-full bg-ivory/15 text-ivory outline-none hover:bg-ivory/25 focus-visible:ring-3 focus-visible:ring-ivory aria-disabled:cursor-default aria-disabled:opacity-35';

function readPhoto(button: HTMLElement) {
  const image = (button.querySelector('img') ??
    button.closest('li')?.querySelector('img')) as HTMLImageElement;
  const { zoom: title = '', text } = button.dataset;
  return {
    title,
    text,
    alt: image.alt || title,
    src: image.src,
    srcSet: image.srcset,
    /** Already on the phone, so it shows while the large one loads. */
    small: image.currentSrc,
    ratio: image.naturalWidth / image.naturalHeight || 1,
  };
}

type Props = { from: HTMLElement; onClose: () => void };

/** The photo a guest tapped, with the others of its section beside it. */
export function Viewer({ from, onClose }: Props) {
  const [photos] = useState(() => {
    const buttons = [
      ...(from.closest('section')?.querySelectorAll<HTMLElement>('[data-zoom]') ?? []),
    ];
    return { first: Math.max(0, buttons.indexOf(from)), all: buttons.map(readPhoto) };
  });
  const [at, setAt] = useState(photos.first);
  const [isOpen, setIsOpen] = useState(true);
  const strip = useRef<HTMLUListElement>(null);
  const count = photos.all.length;
  const photo = photos.all[at];

  // The dialog puts the strip on the page later than this component, so an effect would miss it.
  const startAtFirst = useCallback(
    (list: HTMLUListElement | null) => {
      strip.current = list;
      list?.scrollTo({ left: photos.first * list.clientWidth, behavior: 'instant' });
    },
    [photos],
  );

  // The back button of an Android phone closes this and stays on the page.
  useEffect(() => {
    if (!('CloseWatcher' in window)) return;
    const watcher = new (window.CloseWatcher as new () => EventTarget & { destroy: () => void })();
    watcher.addEventListener('close', () => setIsOpen(false));
    return () => watcher.destroy();
  }, []);

  const go = (way: 1 | -1) => {
    const list = strip.current;
    const next = Math.min(count - 1, Math.max(0, at + way));
    list?.scrollTo({ left: next * list.clientWidth });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    go(event.key === 'ArrowRight' ? 1 : -1);
  };

  const start = useRef<number | null>(null);
  const pull = ({ clientY }: PointerEvent) =>
    start.current === null ? 0 : clientY - start.current;
  const move = (y: number) => strip.current?.style.setProperty('--pull', `${Math.max(0, y)}px`);
  const drop = () => {
    start.current = null;
    move(0);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
      onOpenChangeComplete={(stillOpen) => !stillOpen && onClose()}
    >
      <DialogContent
        showCloseButton={false}
        finalFocus={() => {
          from.focus({ preventScroll: true });
          return false;
        }}
        onKeyDown={onKeyDown}
        onClick={({ target }) => {
          if (!(target as Element).closest('img, button, [data-caption]')) setIsOpen(false);
        }}
        className="inset-0 flex max-w-none translate-0 flex-col gap-0 rounded-none bg-plum/95 p-0 text-ivory ring-0 sm:max-w-none"
      >
        <div className="flex items-center justify-between py-2 pr-2 pl-5">
          <p className="text-onion-50 text-sm tabular-nums">
            {count > 1 && `${at + 1} of ${count}`}
          </p>
          <DialogClose aria-label="Close" className={round}>
            <X aria-hidden="true" className="size-6" />
          </DialogClose>
        </div>
        <ul
          ref={startAtFirst}
          aria-label="Photos"
          // Safari can't scroll it with the arrow keys otherwise.
          tabIndex={count > 1 ? 0 : undefined}
          onScroll={({ currentTarget }) =>
            setAt(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth))
          }
          className="flex min-h-0 flex-1 translate-y-(--pull) snap-x snap-mandatory overflow-x-auto outline-none focus-visible:ring-3 focus-visible:ring-ivory/60 focus-visible:ring-inset overscroll-contain [scrollbar-width:none] motion-safe:scroll-smooth"
        >
          {photos.all.map(({ alt, src, srcSet, small, ratio }, index) => (
            <li
              key={src}
              aria-hidden={index !== at}
              onPointerDown={({ clientY, pointerType, isPrimary }) => {
                start.current = pointerType === 'touch' && isPrimary ? clientY : null;
              }}
              onPointerMove={(event) => move(pull(event))}
              onPointerUp={(event) => (pull(event) > PULL ? setIsOpen(false) : drop())}
              onPointerCancel={drop}
              className="@container-[size] grid w-full flex-none touch-pan-x touch-pinch-zoom snap-center snap-always place-items-center px-3 pointer-fine:px-20"
            >
              <img
                src={src}
                srcSet={srcSet}
                sizes="100vw"
                alt={alt}
                loading={Math.abs(index - at) < 2 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                style={{ '--ratio': ratio, backgroundImage: `url("${small}")` } as CSSProperties}
                className="aspect-(--ratio) w-[min(100cqw,100cqh*var(--ratio))] rounded-xl bg-cover"
              />
            </li>
          ))}
        </ul>
        <div className="flex min-h-24 items-center gap-3 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {count > 1 && <Turn label="Earlier photo" isOver={at === 0} onTurn={() => go(-1)} />}
          <div data-caption className="mx-auto max-w-prose flex-1 text-center">
            <DialogTitle className="text-balance break-words font-bold text-lg leading-tight">
              {photo?.title}
            </DialogTitle>
            <DialogDescription className="mt-1 line-clamp-4 text-pretty break-words text-[15px] text-onion-50">
              {photo?.text}
            </DialogDescription>
          </div>
          {count > 1 && (
            <Turn label="Next photo" isNext isOver={at === count - 1} onTurn={() => go(1)} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

type TurnProps = { label: string; isNext?: boolean; isOver: boolean; onTurn: () => void };

/** Not `disabled` at the end: that would drop the keyboard's place. */
const Turn = ({ label, isNext, isOver, onTurn }: TurnProps) => (
  <button
    type="button"
    aria-label={label}
    aria-disabled={isOver}
    onClick={onTurn}
    className={`${round} flex-none`}
  >
    {isNext ? (
      <ChevronRight aria-hidden="true" className="size-6" />
    ) : (
      <ChevronLeft aria-hidden="true" className="size-6" />
    )}
  </button>
);
