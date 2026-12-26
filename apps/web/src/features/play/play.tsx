import divider from '@design/divider-gold.svg';
import type { getHome } from '@/server/home.ts';
import { NearPart } from '../site/near-part.tsx';
import { Paper } from '../site/paper.tsx';

type Home = Awaited<ReturnType<typeof getHome>>;
export type PlayProps = Pick<Home, 'quiz' | 'perGame' | 'puzzle' | 'turnstileKey'>;

const SECTION = 'play';
const load = () => import('./games.tsx').then(({ Games }) => Games);

/** The games are heavy and different for everyone, so they aren’t in the built page. */
export function Play(props: PlayProps) {
  return (
    <Paper id={SECTION} className="px-5.5 pt-14 pb-13 text-center lg:px-10 lg:pt-27 lg:pb-25">
      <img
        src={divider}
        alt=""
        width={300}
        height={80}
        loading="lazy"
        className="mx-auto mb-2.5 h-auto w-45 scroll-bloom lg:w-55"
      />
      <h2 className="font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
        Play with us
      </h2>
      <p className="mt-2.5 mb-6 text-[15px] text-muted-foreground leading-normal lg:text-[19px]">
        Little games while you wait for the big day.
      </p>
      <NearPart
        section={SECTION}
        load={load}
        props={props}
        what="games"
        className="mx-auto max-w-lg lg:max-w-250"
        waiting="min-h-480 lg:min-h-325"
      />
    </Paper>
  );
}
