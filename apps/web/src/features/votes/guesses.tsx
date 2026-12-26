import { percent } from '@oo27/core/games';
import { Button } from '@oo27/ui/components/button';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGuestForm } from '../site/use-guest-form.tsx';
import type { PredictionsProps } from './predictions.tsx';
import { turnList } from './turns.ts';
import { revealedQuery } from './vote-queries.ts';

const useTurns = turnList('oo27-predictions');

export function Guesses({ predictions, revealDay, turnstileKey }: PredictionsProps) {
  const { turns, turn, pick, next } = useTurns();
  const { data } = useQuery(revealedQuery);
  const list = useRef<HTMLUListElement>(null);

  const revealed = data?.revealed ?? {};
  const open = predictions.filter(({ id }) => !revealed[id]);
  const isDone = open.every(({ id }) => turn.picks[id] !== undefined);

  return (
    <>
      <p className="mb-6 text-balance text-[15px] text-muted-foreground leading-normal lg:text-[19px]">
        {open.length > 0
          ? `Make your guesses now. We reveal the answers on ${revealDay}. Each guess is final.`
          : 'The answers are out! Here’s how everyone guessed.'}
      </p>
      <ul ref={list} tabIndex={-1} className="flex flex-wrap justify-center gap-4 outline-none">
        {predictions.map(({ id, question, options }) => {
          const answer = revealed[id];
          return (
            <li
              key={id}
              className="w-full rounded-3xl bg-card px-4.5 py-6 text-left shadow-card lg:w-[calc((100%-2rem)/3)] lg:p-6"
            >
              <h3 id={`guess-${id}`} className="mb-3.5 text-balance font-bold text-lg leading-snug">
                {question}
              </h3>
              {answer ? (
                <Revealed
                  options={options}
                  {...answer}
                  guesses={turns.flatMap(({ picks }) => picks[id] ?? [])}
                />
              ) : (
                <Options
                  key={turn.id}
                  id={id}
                  voter={turn.id}
                  options={options}
                  picked={turn.picks[id]}
                  turnstileKey={turnstileKey}
                  onPicked={(choice) => pick(id, choice)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <div role="status" className="text-[15px] text-muted-foreground">
        {open.length > 0 && isDone && (
          <div className="mt-6 grid justify-items-center gap-2">
            <p className="text-balance">
              Your guesses are in. Sharing this phone? Let them guess too.
            </p>
            <Button
              variant="outline"
              className="h-12 rounded-full border-onion bg-card px-5 text-[15px] text-plum"
              onClick={() => {
                next();
                list.current?.focus();
              }}
            >
              Someone else’s turn
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

type OptionsProps = {
  id: string;
  voter: string;
  options: string[];
  picked: number | undefined;
  turnstileKey: string;
  onPicked: (choice: number) => void;
};

const row =
  'flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left font-semibold text-[15px]';

function Options({ id, voter, options, picked, turnstileKey, onPicked }: OptionsProps) {
  const { sendForm, prepare, status } = useGuestForm(turnstileKey);
  const queryClient = useQueryClient();
  const [sending, setSending] = useState<number | null>(null);
  const isLocked = sending !== null || picked !== undefined;

  const latest = useRef(prepare);
  latest.current = prepare;
  useEffect(() => {
    latest.current();
  }, []);

  async function guess(choice: number) {
    if (isLocked) return;
    setSending(choice);
    const answer = await sendForm('votePrediction', { id, choice, device: voter });
    setSending(null);
    if (answer) onPicked(answer.choice);
    // The answer may be out since the page opened.
    else queryClient.invalidateQueries({ queryKey: revealedQuery.queryKey });
  }

  return (
    <>
      <fieldset aria-labelledby={`guess-${id}`} className="grid gap-2">
        {options.map((option, choice) => {
          const isMine = picked === choice;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isMine}
              // Not `disabled`, which would lose the keyboard's place.
              aria-disabled={isLocked}
              onClick={() => guess(choice)}
              className={`${row} outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring ${
                isMine
                  ? 'border-plum bg-plum text-ivory'
                  : isLocked
                    ? 'cursor-default border-border bg-card text-muted-foreground'
                    : 'cursor-pointer border-border bg-card hover:border-onion hover:bg-muted'
              }`}
            >
              <span className="min-w-0 break-words">{option}</span>
              {sending === choice && <span className="shrink-0 text-[13px]">Saving…</span>}
              {isMine && (
                <span className="flex shrink-0 items-center gap-1 text-[13px]">
                  <CheckIcon aria-hidden="true" className="size-4" />
                  Your guess
                </span>
              )}
            </button>
          );
        })}
      </fieldset>
      <div className="has-[[role=alert]]:mt-3">{status}</div>
    </>
  );
}

type RevealedProps = { options: string[]; answerIndex: number; votes: number[]; guesses: number[] };

function Revealed({ options, answerIndex, votes, guesses }: RevealedProps) {
  const total = votes.reduce((sum, count) => sum + count, 0);
  const right = guesses.filter((guess) => guess === answerIndex).length;
  return (
    <>
      <ul className="grid gap-2">
        {options.map((option, index) => {
          const isAnswer = index === answerIndex;
          const share = percent(votes[index] ?? 0, total);
          return (
            <li
              key={option}
              className={`${row} relative overflow-hidden ${isAnswer ? 'border-plum' : 'border-border'}`}
            >
              <div
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 ${isAnswer ? 'bg-onion/45' : 'bg-muted'}`}
                style={{ width: `${share}%` }}
              />
              <span className="relative min-w-0 break-words">
                {option}
                {isAnswer && (
                  <span className="flex items-center gap-1 text-[13px] text-plum">
                    <CheckIcon aria-hidden="true" className="size-4" />
                    The answer
                  </span>
                )}
              </span>
              <span className="relative shrink-0 tabular-nums">{share}%</span>
            </li>
          );
        })}
      </ul>
      {guesses.length > 0 && <p className="mt-3 text-[15px]">{verdict(right, guesses, options)}</p>}
    </>
  );
}

function verdict(right: number, guesses: number[], options: string[]) {
  if (guesses.length > 1) return `Right guesses on this phone: ${right} of ${guesses.length}.`;
  if (right) return 'You guessed it!';
  return `You guessed “${options[guesses[0] ?? 0]}”. Not this time!`;
}
