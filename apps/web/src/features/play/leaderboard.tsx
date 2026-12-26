import type { Game } from '@oo27/core/enums';
import { scoreText } from '@oo27/core/play';
import { Button } from '@oo27/ui/components/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@oo27/ui/components/tabs';
import { useQuery } from '@tanstack/react-query';
import { GameCard } from './game-card.tsx';
import { useScoresHere } from './player.ts';
import { scoresQuery } from './score-query.ts';

const tabs = [
  ['quiz', 'Quiz'],
  ['puzzle', 'Puzzle'],
  ['memory', 'Memory'],
] as const satisfies [Game, string][];

type Props = { game: Game; onChange: (game: Game) => void };

export const Leaderboard = ({ game, onChange }: Props) => (
  <GameCard id="play-board" kicker="Hall of fame" title="Leaderboard">
    <Tabs value={game} onValueChange={onChange} className="gap-3">
      <TabsList aria-label="Game" className="w-full rounded-full bg-onion-50">
        {tabs.map(([value, label]) => (
          <TabsTrigger
            key={value}
            value={value}
            className="rounded-full font-semibold text-[15px] text-plum data-active:bg-plum data-active:text-ivory data-active:hover:text-ivory"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(([value]) => (
        <TabsContent key={value} value={value} className="min-h-60 text-base">
          <Rows game={value} />
        </TabsContent>
      ))}
    </Tabs>
  </GameCard>
);

function Rows({ game }: { game: Game }) {
  const { data, error, refetch, isFetching } = useQuery(scoresQuery(game));
  const here = useScoresHere();
  if (!data) {
    return (
      <div
        role="status"
        className="grid min-h-60 place-content-center justify-items-center gap-3 text-balance text-center text-muted-foreground"
      >
        {error && !isFetching ? (
          <>
            {error.message}
            <Button variant="outline" className="h-11 px-5" onClick={() => refetch()}>
              Try again
            </Button>
          </>
        ) : (
          'Getting the scores…'
        )}
      </div>
    );
  }
  if (data.scores.length === 0) {
    return (
      <p className="grid min-h-60 place-content-center text-balance text-center text-muted-foreground">
        Nobody is here yet. Play a round and be the first!
      </p>
    );
  }
  return (
    <ol className="grid gap-2">
      {data.scores.map(({ id, nickname, value }, index) => {
        const isHere = here.some((score) => score.id === id);
        return (
          <li
            key={id}
            className={`flex min-h-13 items-center gap-3 rounded-[14px] border bg-background px-3 py-2 ${isHere ? 'border-plum-2' : ''}`}
          >
            <span
              className={`grid size-7.5 flex-none place-items-center rounded-full font-bold text-plum text-sm ${index === 0 ? 'bg-champagne' : 'bg-onion-50'}`}
            >
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 break-words font-semibold">
              {nickname}
              {isHere && (
                <span className="block font-normal text-muted-foreground text-sm">Played here</span>
              )}
            </span>
            <span className="flex-none font-bold text-plum-2 tabular-nums">
              {scoreText(game, value)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
