import { canReveal, percent } from '@oo27/core/games';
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
import { Badge } from '@oo27/ui/components/badge';
import { Button } from '@oo27/ui/components/button';
import { Meter } from '@oo27/ui/components/meter';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Choice } from '../admin/choice.tsx';
import { ItemList } from '../content/item-list.tsx';
import type { Content, Item } from '../content/queries.ts';
import { PredictionForm } from './forms.tsx';
import { useSetAnswer, useSetRevealed, votesOptions } from './queries.ts';

type Row = Item<'predictions'>;
const NOT_YET = 'none';

export function PredictionsTab({ content }: { content: Content }) {
  const { data: votes } = useQuery(votesOptions());
  const { weddingAt } = content;
  const [revealing, setRevealing] = useState<Row | null>(null);
  const setRevealed = useSetRevealed();
  const isTime = weddingAt !== null && canReveal(weddingAt);
  const votesFor = (id: string) => votes?.predictions[id] ?? [];

  return (
    <>
      <ItemList
        kind="predictions"
        rows={content.predictions}
        noun="question"
        help={
          isTime || !weddingAt
            ? 'Set the right answer, then reveal it to guests.'
            : `Guests guess before the day. You can set the answers now, and reveal them from ${formatDay(weddingAt)}.`
        }
        nameOf={({ question }) => question}
        form={(row, close) => (
          <PredictionForm
            row={row}
            close={close}
            keepAll={
              row !== undefined &&
              (row.answerIndex !== null || !votes || votesFor(row.id).length > 0)
            }
          />
        )}
      >
        {(row) => (
          <>
            <h2 className="font-semibold">{row.question}</h2>
            <Guesses row={row} votes={votesFor(row.id)} />
            <div className="flex flex-wrap items-end gap-3 pt-2">
              <Answer row={row} />
              {row.revealed ? (
                <Button
                  variant="outline"
                  onClick={() => setRevealed.mutate({ id: row.id, revealed: false })}
                >
                  Hide the answer again
                </Button>
              ) : (
                isTime &&
                row.answerIndex !== null && (
                  <Button onClick={() => setRevealing(row)}>Reveal to guests</Button>
                )
              )}
              {row.revealed && <Badge className="mb-3">Revealed</Badge>}
            </div>
          </>
        )}
      </ItemList>
      <AlertDialog open={revealing !== null} onOpenChange={(open) => !open && setRevealing(null)}>
        <AlertDialogContent>
          {revealing && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Reveal “{revealing.options[revealing.answerIndex ?? 0]}” to guests?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  It answers “{revealing.question}”. Voting closes, and guests see who was right.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Not yet</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    setRevealed.mutate({ id: revealing.id, revealed: true });
                    setRevealing(null);
                  }}
                >
                  Reveal answer
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Guesses({ row, votes }: { row: Row; votes: number[] }) {
  const total = votes.reduce((sum, count) => sum + count, 0);
  return (
    <div className="grid gap-3 py-1">
      {row.options.map((option, i) => {
        const count = votes[i] ?? 0;
        const share = percent(count, total);
        return (
          <Meter
            key={option}
            label={i === row.answerIndex ? `${option} (the answer)` : option}
            text={`${count} · ${share}%`}
            value={share}
          />
        );
      })}
    </div>
  );
}

function Answer({ row }: { row: Row }) {
  const save = useSetAnswer();
  const current = save.isPending ? save.variables.answerIndex : row.answerIndex;
  const options = row.options.map((label, i) => ({ value: String(i), label }));
  return (
    <Choice
      label="Right answer"
      value={current === null ? NOT_YET : String(current)}
      options={row.revealed ? options : [{ value: NOT_YET, label: 'Not set yet' }, ...options]}
      onChange={(value) =>
        save.mutate({ id: row.id, answerIndex: value === NOT_YET ? null : Number(value) })
      }
    />
  );
}
