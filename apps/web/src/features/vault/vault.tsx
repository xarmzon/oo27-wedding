import type { PublicOutput } from '@oo27/core/public-api';
import { formatDaysLeft } from '@oo27/core/time';
import { Heart, Lock } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import type { getHome } from '@/server/home.ts';
import { Img } from '../photos/img.tsx';
import { Paper } from '../site/paper.tsx';
import { useLive } from '../site/use-live.ts';
import { Zoom } from '../viewer/zoom.tsx';

type Memory = PublicOutput<'live'>['memories'][number];
type Slot = Awaited<ReturnType<typeof getHome>>['vault'][number];

const never = () => () => {};
const picture = 'size-21 flex-none rounded-[14px]';

/** The page knows the memories that were open when it was built. Live data adds those opened since. */
export function Vault({ slots }: { slots: Slot[] }) {
  const live = useLive()?.memories;
  const memories = slots.map(({ n, memory }) => live?.find((item) => item.n === n) ?? memory);
  const open = memories.filter(Boolean).length;
  if (slots.length === 0) return null;
  return (
    // From its bottom, so the pattern runs on into the story below.
    <Paper id="memories" className="bg-bottom-left px-5.5 py-14 text-center md:py-28">
      <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
        Memory vault
      </p>
      <h2 className="mt-1.5 text-balance font-bold text-3xl leading-[1.1] tracking-[-0.03em] md:text-5xl">
        A new memory every month
      </h2>
      <p className="mt-2 mb-5 text-balance text-[15px] text-muted-foreground leading-normal md:text-[19px]">
        {open < slots.length
          ? `${open} of ${slots.length} unlocked. The rest open one by one as the big day gets closer.`
          : `All ${open} are open.`}
      </p>
      <ul className="mx-auto grid max-w-190 gap-2.5 text-left md:grid-cols-2 md:gap-3">
        {slots.map((slot, index) => {
          const memory = memories[index];
          return (
            <li
              key={slot.n}
              className="relative flex items-center gap-3.5 rounded-3xl bg-card p-4 shadow-card"
            >
              {memory ? (
                <OpenMemory memory={memory} opens={slot.opens} />
              ) : (
                <LockedMemory {...slot} place={index + 1} />
              )}
            </li>
          );
        })}
      </ul>
    </Paper>
  );
}

const label = 'font-semibold text-xs uppercase tracking-[0.14em]';

function OpenMemory({ memory, opens }: { memory: Memory; opens: string }) {
  return (
    <>
      {memory.imageKey ? (
        <Img
          photoKey={memory.imageKey}
          alt={memory.imageAlt}
          sizes="84px"
          className={`${picture} object-cover`}
        />
      ) : (
        <span className={`${picture} grid place-items-center bg-onion-50 text-plum-2`}>
          <Heart aria-hidden="true" className="size-7" />
        </span>
      )}
      <div className="min-w-0">
        <p className={`${label} text-plum-2`}>Unlocked · {opens}</p>
        <h3 className="mt-1 break-words font-bold text-[17px] leading-tight">{memory.title}</h3>
        <p className="mt-1 break-words text-muted-foreground text-sm">{memory.text}</p>
        {memory.imageKey && (
          <Zoom
            title={memory.title}
            text={memory.text}
            className="mt-1 rounded-3xl font-semibold text-plum-2 text-sm underline underline-offset-4 after:absolute after:inset-0 after:rounded-3xl"
          >
            See the photo<span className="sr-only"> of {memory.title}</span>
          </Zoom>
        )}
      </div>
    </>
  );
}

function LockedMemory({ place, opens, unlockAt }: Slot & { place: number }) {
  // The page is built long before it is read, so only the browser knows how many days are left.
  const left = useSyncExternalStore(
    never,
    () => formatDaysLeft(unlockAt, new Date()),
    () => 'soon',
  );
  return (
    <>
      <span className={`${picture} grid place-items-center bg-plum text-champagne`}>
        <Lock aria-hidden="true" className="size-7" />
      </span>
      <div>
        <p className={`${label} text-muted-foreground`}>Locked · opens {opens}</p>
        <h3 className="mt-1 font-bold text-[17px] leading-tight">Memory #{place}</h3>
        <p className="mt-1 text-muted-foreground text-sm">
          Unlocks <strong className="text-plum">{left}</strong>.{' '}
          <span className="whitespace-nowrap">Come back!</span>
        </p>
      </div>
    </>
  );
}
