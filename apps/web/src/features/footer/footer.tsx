import gold from '@design/oo27-gold.png?w=440&format=avif;webp&as=picture';
import plum from '@design/oo27-plum.png?w=360&format=avif;webp&as=picture';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { getSecret } from '@/server/secret.ts';
import { Picture } from '../site/picture.tsx';

const TAPS = 7;
/** It starts loading here, to be ready by the last tap. */
const CURIOUS = 4;

function hint(taps: number, secret: { isFetching: boolean; isError: boolean }) {
  const left = TAPS - taps;
  if (taps === 0) return `Psst… we hid a secret here. Tap our logo ${TAPS} times to open it.`;
  if (left > 0) return left === 1 ? 'One more tap…' : `Keep going! ${left} more taps…`;
  if (secret.isFetching) return 'Opening it…';
  return secret.isError ? 'That didn’t open. Tap the logo again.' : 'You found it!';
}

type Props = { bride: string; groom: string; day: string; hashtag: string };

export function Footer({ bride, groom, day, hashtag }: Props) {
  const [taps, setTaps] = useState(0);
  const names = `${bride} & ${groom}`;
  const secret = useQuery({
    queryKey: ['secret'],
    queryFn: async () => {
      const [{ SecretNote }, message] = await Promise.all([
        import('./secret-note.tsx'),
        getSecret(),
      ]);
      return { SecretNote, message };
    },
    enabled: taps >= CURIOUS,
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
    // Offline it would wait without an error, and the hint would say “You found it!”.
    networkMode: 'always',
  });
  function tap() {
    setTaps((count) => Math.min(TAPS, count + 1));
    if (secret.isError) secret.refetch();
  }
  const found = secret.data;
  return (
    <footer className="bg-plum px-6 pt-11 pb-20 text-center text-onion-50 text-sm md:border-border md:border-t md:bg-blush md:pt-7 md:text-muted-foreground">
      <button
        type="button"
        onClick={tap}
        className="mx-auto block w-55 touch-manipulation select-none rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ivory md:w-45 md:focus-visible:ring-ring"
      >
        <Picture
          source={gold}
          alt="Our 27 logo"
          sizes="220px"
          draggable={false}
          className="h-auto w-full brightness-150 md:hidden"
        />
        <Picture
          source={plum}
          alt="Our 27 logo"
          sizes="180px"
          draggable={false}
          className="hidden h-auto w-full md:block"
        />
      </button>
      <p className="mt-5 font-semibold text-[17px] text-ivory md:hidden">With love, {names}</p>
      <p role="status" className="mt-3 min-h-[2lh] text-balance text-[15px] md:mt-1.5 md:min-h-0">
        {hint(taps, secret)}
      </p>
      <div className="mx-auto mt-6 flex max-w-5xl flex-col items-center gap-2 md:flex-row md:justify-between">
        <p>
          <span className="hidden md:inline">{names} · </span>
          {day} · {hashtag}
        </p>
        <p>Designed and built by the groom.</p>
      </div>
      {taps === TAPS && found && (
        <found.SecretNote message={found.message} from={names} onClose={() => setTaps(0)} />
      )}
    </footer>
  );
}
