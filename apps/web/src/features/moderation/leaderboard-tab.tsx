import type { Game } from '@oo27/core/enums';
import { bannedTermSchema, formatScore, LEADERBOARD_SIZE } from '@oo27/core/moderation';
import { formatDay } from '@oo27/core/time';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@oo27/ui/components/alert-dialog';
import { Button } from '@oo27/ui/components/button';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { BanIcon, EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import { FilterButtons } from '../admin/filter-buttons.tsx';
import { scoresOptions, useHideScore, useRuleMutations } from './queries.ts';

const gameOptions = [
  { value: 'quiz', label: 'Quiz' },
  { value: 'puzzle', label: 'Puzzle' },
  { value: 'memory', label: 'Memory' },
] as const;

type Props = { game: Game; onChange: (game: Game) => void };

export function LeaderboardTab({ game, onChange }: Props) {
  const { data } = useQuery(scoresOptions(game));
  const hide = useHideScore(game);
  const [banning, setBanning] = useState<string | null>(null);
  const shown = data?.filter(({ hidden }) => !hidden) ?? [];

  return (
    <div className="grid gap-4">
      <FilterButtons label="Game" value={game} options={gameOptions} onChange={onChange} />
      {!data && <Skeleton className="h-96 rounded-2xl" />}
      {data?.length === 0 && (
        <p className="rounded-2xl border border-dashed bg-card px-6 py-16 text-center text-muted-foreground">
          Nobody has played this game yet.
        </p>
      )}
      {data && data.length > 0 && (
        <>
          <p className="text-muted-foreground text-sm">
            {game === 'quiz' ? 'The highest score wins.' : 'The lowest score wins.'} Showing up to{' '}
            {LEADERBOARD_SIZE}.
          </p>
          <ul className="divide-y rounded-2xl border bg-card">
            {data.map((score) => (
              <li key={score.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
                <span className="w-6 text-muted-foreground tabular-nums">
                  {score.hidden ? '–' : shown.indexOf(score) + 1}
                </span>
                <div className="min-w-0 flex-1 basis-40">
                  <p
                    className={`break-words font-medium ${score.hidden ? 'text-muted-foreground' : ''}`}
                  >
                    {score.nickname}
                    {score.hidden && ' (hidden)'}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {formatScore(game, score.value)} · {formatDay(score.createdAt)}
                  </p>
                </div>
                <div className="ml-auto flex">
                  <Button
                    variant="ghost"
                    aria-label={`${score.hidden ? 'Show' : 'Hide'} ${score.nickname}`}
                    onClick={() => hide.mutate({ id: score.id, hidden: !score.hidden })}
                  >
                    {score.hidden ? <EyeIcon /> : <EyeOffIcon />}
                    {score.hidden ? 'Show' : 'Hide'}
                  </Button>
                  {bannedTermSchema.safeParse(score.nickname).success && (
                    <Button
                      variant="ghost"
                      aria-label={`Ban ${score.nickname}`}
                      onClick={() => setBanning(score.nickname)}
                    >
                      <BanIcon />
                      Ban
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <AlertDialog open={banning !== null} onOpenChange={(open) => !open && setBanning(null)}>
        <AlertDialogContent>
          {banning && <ConfirmBan nickname={banning} close={() => setBanning(null)} />}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ConfirmBan({ nickname, close }: { nickname: string; close: () => void }) {
  const { ban } = useRuleMutations();
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Ban the nickname “{nickname}”?</AlertDialogTitle>
        <AlertDialogDescription>
          Its scores are hidden in every game. Wishes and songs that contain it get flagged for you
          to check, so only hide the score if this is also a guest’s real name.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep nickname</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          onClick={() => {
            ban.mutate(nickname);
            close();
          }}
        >
          Ban nickname
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
