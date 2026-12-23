import { percent } from '@oo27/core/games';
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
import { DropdownMenuItem } from '@oo27/ui/components/dropdown-menu';
import { useQuery } from '@tanstack/react-query';
import { RotateCcwIcon } from 'lucide-react';
import { useState } from 'react';
import { ItemList } from '../content/item-list.tsx';
import type { Item } from '../content/queries.ts';
import { LikelyForm } from './forms.tsx';
import { useResetVotes, votesOptions } from './queries.ts';

const votesText = (count: number) => `${count} ${count === 1 ? 'vote' : 'votes'}`;

function Split({ votes: [sayo = 0, kayode = 0] }: { votes: number[] }) {
  const total = sayo + kayode;
  if (total === 0) return <p className="text-muted-foreground text-sm">No votes yet</p>;
  const share = percent(sayo, total);
  return (
    <div className="grid gap-1.5 text-sm">
      <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        <span className="bg-primary" style={{ width: `${share}%` }} />
        <span className="flex-1 bg-primary/30" />
      </div>
      <p className="flex flex-wrap justify-between gap-x-4 tabular-nums">
        <span>
          Sayo {share}% <span className="text-muted-foreground">({votesText(sayo)})</span>
        </span>
        <span>
          Kayode {100 - share}% <span className="text-muted-foreground">({votesText(kayode)})</span>
        </span>
      </p>
    </div>
  );
}

export function LikelyTab({ rows }: { rows: Item<'likely'>[] }) {
  const { data: votes } = useQuery(votesOptions());
  const reset = useResetVotes();
  const [resetting, setResetting] = useState<Item<'likely'> | null>(null);
  const votesFor = (id: string) => votes?.likely[id] ?? [];
  const totalFor = (id: string) => votesFor(id).reduce((sum, count) => sum + count, 0);

  return (
    <>
      <ItemList
        kind="likely"
        rows={rows}
        noun="question"
        help="Guests pick Sayo or Kayode, then see how everyone voted."
        nameOf={({ question }) => question}
        form={(row, close) => <LikelyForm row={row} close={close} />}
        menu={(row) =>
          totalFor(row.id) > 0 && (
            <DropdownMenuItem onClick={() => setResetting(row)}>
              <RotateCcwIcon />
              Reset votes
            </DropdownMenuItem>
          )
        }
      >
        {({ id, question }) => (
          <>
            <h2 className="font-semibold">{question}</h2>
            {votes && <Split votes={votesFor(id)} />}
          </>
        )}
      </ItemList>
      <AlertDialog open={resetting !== null} onOpenChange={(open) => !open && setResetting(null)}>
        <AlertDialogContent>
          {resetting && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset these votes?</AlertDialogTitle>
                <AlertDialogDescription>
                  “{resetting.question}” has {votesText(totalFor(resetting.id))}. They will be
                  deleted for good, and everyone can vote again.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep votes</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    reset.mutate(resetting.id);
                    setResetting(null);
                  }}
                >
                  Reset votes
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
