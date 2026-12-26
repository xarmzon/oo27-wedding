import type { getHome } from '@/server/home.ts';
import { NearPart } from '../site/near-part.tsx';

type Home = Awaited<ReturnType<typeof getHome>>;
export type LikelyProps = {
  questions: Home['likely'];
  /** Sayo, then Kayode, in the order of the votes. */
  names: [string, string];
  turnstileKey: string;
};

const SECTION = 'likely';
const load = () => import('./likely-votes.tsx').then(({ LikelyVotes }) => LikelyVotes);

export function Likely(props: LikelyProps) {
  if (props.questions.length === 0) return null;
  return (
    <section id={SECTION} className="bg-plum px-5.5 py-14 text-center text-ivory lg:px-10 lg:py-25">
      <p className="font-semibold text-[13px] text-champagne uppercase tracking-[0.2em]">
        Cast your vote
      </p>
      <h2 className="mt-1.5 mb-6 text-balance font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
        Who’s more likely to…
      </h2>
      <NearPart
        section={SECTION}
        load={load}
        props={props}
        what="questions"
        className="mx-auto max-w-lg lg:max-w-170"
        waiting="min-h-62"
      />
    </section>
  );
}
