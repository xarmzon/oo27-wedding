import { percent } from '@oo27/core/games';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useGuestForm } from '../site/use-guest-form.tsx';
import type { LikelyProps } from './likely.tsx';
import { turnList } from './turns.ts';
import { likelyQuery } from './vote-queries.ts';

const useTurns = turnList('oo27-likely');
const sides = [0, 1] as const;
const colours = ['bg-onion', 'bg-champagne'] as const;

const focus =
  'cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ivory focus-visible:ring-offset-2 focus-visible:ring-offset-plum';
const lightButton = `min-h-13 w-full rounded-[14px] bg-onion-50 px-4 font-bold text-base text-plum hover:bg-white ${focus}`;
const quietButton = `min-h-12 rounded-full border border-onion/50 px-5 font-semibold text-[15px] text-ivory hover:bg-white/10 ${focus}`;

type Votes = readonly [number, number] | undefined;

export function LikelyVotes({ questions, names, turnstileKey }: LikelyProps) {
  const { turn, pick, next } = useTurns();
  const { sendForm, prepare, status } = useGuestForm(turnstileKey);
  const queryClient = useQueryClient();
  const { data, isError, refetch } = useQuery(likelyQuery);
  const [sending, setSending] = useState<0 | 1 | null>(null);
  /** The question just voted on, whose result is showing. */
  const [shown, setShown] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const open = questions.findIndex(({ id }) => turn.picks[id] === undefined);
  const at = shown ? questions.findIndex(({ id }) => id === shown) : open;
  const question = questions[at];
  const picked = question && turn.picks[question.id];

  const latest = useRef(prepare);
  latest.current = prepare;
  useEffect(() => {
    latest.current();
  }, []);

  // The button that was just used is gone.
  const focusHeading = () =>
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));

  async function vote(id: string, choice: 0 | 1) {
    setSending(choice);
    const answer = await sendForm('voteLikely', { id, choice, device: turn.id });
    setSending(null);
    if (!answer) return;
    queryClient.setQueryData(likelyQuery.queryKey, (old) => ({
      votes: { ...old?.votes, [id]: answer.votes },
    }));
    setShown(id);
    pick(id, answer.choice);
    focusHeading();
  }

  function goOn() {
    setShown(null);
    focusHeading();
  }

  const failed = isError && !data && (
    <p role="alert" className="text-[15px]">
      The votes didn’t load.{' '}
      <button type="button" onClick={() => refetch()} className={`min-h-11 underline ${focus}`}>
        Try again
      </button>
    </p>
  );
  const headingClass = 'text-balance font-bold tracking-[-0.02em] outline-none';

  return (
    <div className="rounded-3xl border border-onion/25 bg-white/7 px-4.5 py-6 lg:p-7">
      {question ? (
        <>
          <p className="font-semibold text-[13px] text-onion-50">
            {at + 1} of {questions.length}
          </p>
          <h3
            ref={heading}
            tabIndex={-1}
            className={`mt-1.5 mb-5 text-2xl leading-tight lg:text-[28px] ${headingClass}`}
          >
            {question.question}
          </h3>
          {picked === undefined ? (
            <fieldset disabled={sending !== null} className="grid grid-cols-2 gap-3">
              <legend className="sr-only">Vote for one</legend>
              {sides.map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => vote(question.id, side)}
                  className={`min-h-18 min-w-0 break-words rounded-[18px] px-2 font-extrabold text-plum text-xl transition-[filter,opacity] hover:brightness-110 ${colours[side]} ${sending !== null && sending !== side ? 'opacity-50' : ''} ${focus}`}
                >
                  {names[side]}
                </button>
              ))}
            </fieldset>
          ) : (
            <div className="grid gap-4 text-left">
              <Split names={names} votes={data?.votes[question.id]} picked={picked} />
              {failed}
              <button type="button" onClick={goOn} className={lightButton}>
                {open < 0 ? 'See all the votes' : 'Next question'}
              </button>
            </div>
          )}
          <p role="status" className="mt-3 text-[13px] text-onion-50 empty:hidden">
            {sending !== null && `Counting your vote for ${names[sending]}…`}
          </p>
        </>
      ) : (
        <>
          <h3
            ref={heading}
            tabIndex={-1}
            className={`text-2xl leading-tight lg:text-[28px] ${headingClass}`}
          >
            Here’s what everyone thinks
          </h3>
          {failed}
          <ul className="mt-5 grid gap-5 text-left">
            {questions.map(({ id, question }) => (
              <li key={id}>
                <p className="mb-1.5 font-semibold">{question}</p>
                <Line names={names} votes={data?.votes[id]} picked={turn.picks[id]} />
              </li>
            ))}
          </ul>
          <div className="mt-6 grid justify-items-center gap-2">
            <p className="text-balance text-[15px] text-onion-50">
              Sharing this phone? Let them vote too.
            </p>
            <button
              type="button"
              onClick={() => {
                next();
                goOn();
              }}
              className={quietButton}
            >
              Someone else’s turn
            </button>
          </div>
        </>
      )}
      <div className="grid justify-items-center has-[[role=alert]]:mt-3 [&_[role=alert]]:rounded-xl [&_[role=alert]]:bg-card [&_[role=alert]]:px-4 [&_[role=alert]]:py-2.5">
        {status}
      </div>
    </div>
  );
}

type ResultProps = { names: [string, string]; votes: Votes; picked: number | undefined };

/** Together they are always 100. */
function shares(votes: Votes): [number, number] | null {
  if (!votes) return null;
  const total = votes[0] + votes[1];
  const first = percent(votes[0], total);
  return total === 0 ? [0, 0] : [first, 100 - first];
}

function Split({ names, votes, picked }: ResultProps) {
  const share = shares(votes);
  return (
    <ul className="grid gap-3">
      {sides.map((side) => (
        <li key={side}>
          <p className="mb-1.5 flex justify-between gap-3 font-semibold text-[15px]">
            <span className="min-w-0 break-words">
              {names[side]}
              {picked === side && ' (your vote)'}
            </span>
            <span className="tabular-nums">{share ? `${share[side]}%` : '…'}</span>
          </p>
          <div className="h-3 overflow-hidden rounded-full bg-white/12">
            <div
              className={`h-full rounded-full transition-[width] duration-600 motion-reduce:transition-none starting:w-0! ${colours[side]}`}
              style={{ width: `${share?.[side] ?? 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Both sides on one bar, to fit every question on the screen. */
function Line({ names, votes, picked }: ResultProps) {
  const share = shares(votes);
  return (
    <>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-white/12">
        {sides.map((side) => (
          <div key={side} className={colours[side]} style={{ width: `${share?.[side] ?? 0}%` }} />
        ))}
      </div>
      <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-onion-50 text-sm tabular-nums">
        {sides.map((side) => (
          <span key={side} className={picked === side ? 'font-bold text-ivory' : ''}>
            {names[side]} {share ? `${share[side]}%` : '…'}
            {picked === side && ' (your vote)'}
          </span>
        ))}
      </p>
    </>
  );
}
