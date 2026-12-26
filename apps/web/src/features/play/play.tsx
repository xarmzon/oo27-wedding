import divider from '@design/divider-gold.svg';
import { type ComponentType, useCallback, useEffect, useState } from 'react';
import type { getHome } from '@/server/home.ts';
import { isNear } from '../site/is-near.ts';
import { Paper } from '../site/paper.tsx';

type Home = Awaited<ReturnType<typeof getHome>>;
export type PlayProps = Pick<Home, 'quiz' | 'perGame' | 'puzzle' | 'turnstileKey'>;

const SECTION = 'play';

/** The games are heavy and different for everyone, so they aren’t in the built page. */
export function Play(props: PlayProps) {
  const [games, setGames] = useState<{ Games: ComponentType<PlayProps> } | 'failed'>();
  const load = useCallback(
    () =>
      import('./games.tsx').then(
        ({ Games }) => setGames({ Games }),
        () => setGames('failed'),
      ),
    [],
  );
  useEffect(() => {
    isNear(SECTION).then(load);
  }, [load]);

  const isReady = games && games !== 'failed';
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
      <div className={`mx-auto max-w-lg lg:max-w-250 ${isReady ? '' : 'min-h-480 lg:min-h-325'}`}>
        {isReady ? (
          <games.Games {...props} />
        ) : (
          <div
            role="status"
            className="grid min-h-60 place-content-center justify-items-center gap-3 rounded-3xl bg-card p-6 text-muted-foreground shadow-card"
          >
            {games === 'failed' ? (
              <>
                The games didn’t load. Check your connection.
                <button
                  type="button"
                  onClick={load}
                  className="min-h-12 cursor-pointer rounded-[14px] border border-onion px-5 font-semibold text-plum outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
                >
                  Try again
                </button>
              </>
            ) : (
              'Getting the games…'
            )}
          </div>
        )}
      </div>
    </Paper>
  );
}
