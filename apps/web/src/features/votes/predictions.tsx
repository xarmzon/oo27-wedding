import type { getHome } from '@/server/home.ts';
import { NearPart } from '../site/near-part.tsx';
import { Paper } from '../site/paper.tsx';

type Home = Awaited<ReturnType<typeof getHome>>;
export type PredictionsProps = Pick<Home, 'predictions' | 'revealDay' | 'turnstileKey'>;

const SECTION = 'predictions';
const load = () => import('./guesses.tsx').then(({ Guesses }) => Guesses);

export function Predictions(props: PredictionsProps) {
  if (props.predictions.length === 0) return null;
  return (
    <Paper id={SECTION} className="px-5.5 py-14 text-center lg:px-10 lg:py-25">
      <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
        Place your bets
      </p>
      <h2 className="mt-1.5 text-balance font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
        Wedding day predictions
      </h2>
      <NearPart
        section={SECTION}
        load={load}
        props={props}
        what="predictions"
        className="mx-auto mt-2.5 max-w-lg lg:max-w-250"
        waiting="min-h-220 lg:min-h-90"
      />
    </Paper>
  );
}
