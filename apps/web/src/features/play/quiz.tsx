import { type PickedQuestion, pickQuestions, quizVerdict } from '@oo27/core/play';
import { Button } from '@oo27/ui/components/button';
import { Check, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { GameCard, mainButton } from './game-card.tsx';
import type { PlayProps } from './play.tsx';

const words = ['Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

type Props = {
  pool: PlayProps['quiz'];
  perGame: number;
  /** Offers to put the result on the leaderboard. */
  save: (right: number) => ReactNode;
};

export function Quiz({ pool, perGame, save }: Props) {
  const [round, setRound] = useState(() => ({ n: 0, questions: pickQuestions(pool, perGame) }));
  /** What the guest chose, one for each question so far. */
  const [picks, setPicks] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const { questions } = round;
  const question = questions[at];
  const right = picks.filter((pick, index) => pick === questions[index]?.answer).length;

  const again = () => {
    setRound(({ n }) => ({ n: n + 1, questions: pickQuestions(pool, perGame) }));
    setPicks([]);
    setAt(0);
  };
  return (
    <GameCard
      id="play-quiz"
      kicker="Game time"
      title="How well do you know us?"
      text={`${words[perGame - 3] ?? 'A few'} random questions from our story, new ones every time you play.`}
      isWon={!question}
    >
      {question ? (
        <>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="font-semibold text-[13px] text-plum-2">
              Question {at + 1} of {questions.length}
            </p>
            <span aria-hidden="true" className="flex gap-1.5">
              {questions.map(({ question: key }, index) => (
                <span
                  key={key}
                  className={`size-2 rounded-full ${dot(picks[index], questions[index], index === at)}`}
                />
              ))}
            </span>
          </div>
          <Ask
            key={`${round.n}-${at}`}
            question={question}
            pick={picks[at]}
            isFirst={at === 0 && round.n === 0}
            isLast={at === questions.length - 1}
            onPick={(pick) => setPicks([...picks, pick])}
            onNext={() => setAt(at + 1)}
          />
        </>
      ) : (
        <Result right={right} total={questions.length} onAgain={again}>
          {save(right)}
        </Result>
      )}
    </GameCard>
  );
}

function dot(pick: string | undefined, question: PickedQuestion | undefined, isNow: boolean) {
  if (pick !== undefined) return pick === question?.answer ? 'bg-plum' : 'bg-onion';
  return isNow ? 'bg-plum-2' : 'bg-onion-50';
}

type AskProps = {
  question: PickedQuestion;
  pick: string | undefined;
  /** The page just opened, so the keyboard stays where it is. */
  isFirst: boolean;
  isLast: boolean;
  onPick: (option: string) => void;
  onNext: () => void;
};

function Ask({ question, pick, isFirst, isLast, onPick, onNext }: AskProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const [startsHere] = useState(!isFirst);
  useEffect(() => {
    if (startsHere) title.current?.focus({ preventScroll: true });
  }, [startsHere]);
  const isAnswered = pick !== undefined;
  return (
    <>
      <h4
        ref={title}
        tabIndex={-1}
        className="mb-4 text-pretty break-words font-bold text-[22px] leading-tight tracking-[-0.02em] outline-none"
      >
        {question.question}
      </h4>
      <ul className="grid gap-2.5">
        {question.options.map((option) => (
          <li key={option}>
            <Option
              text={option}
              isAnswered={isAnswered}
              isRight={option === question.answer}
              isPicked={option === pick}
              onPick={() => !isAnswered && onPick(option)}
            />
          </li>
        ))}
      </ul>
      <div role="status">
        {isAnswered && (
          <p className="mt-4 text-pretty break-words rounded-2xl bg-blush px-4 py-3 text-[15px] leading-normal motion-safe:animate-[rise-in_0.3s]">
            <strong>{pick === question.answer ? 'That’s right!' : 'Not quite.'}</strong>{' '}
            {question.feedback}
          </p>
        )}
      </div>
      {isAnswered && (
        <Button className={`mt-3 ${mainButton}`} onClick={onNext}>
          {isLast ? 'See my score' : 'Next question'}
        </Button>
      )}
    </>
  );
}

type OptionProps = {
  text: string;
  isAnswered: boolean;
  isRight: boolean;
  isPicked: boolean;
  onPick: () => void;
};

function Option({ text, isAnswered, isRight, isPicked, onPick }: OptionProps) {
  const isWrong = isAnswered && isPicked && !isRight;
  const look =
    isAnswered && isRight
      ? 'border-plum bg-plum text-ivory'
      : isWrong
        ? 'border-onion bg-onion-50 text-plum line-through'
        : isAnswered
          ? 'bg-card text-muted-foreground'
          : 'cursor-pointer bg-card hover:border-plum-2 hover:bg-blush';
  return (
    // Not `disabled` after an answer: that would drop the keyboard's place.
    <button
      type="button"
      aria-disabled={isAnswered}
      onClick={onPick}
      className={`flex min-h-12.5 w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left font-semibold text-base leading-snug outline-none focus-visible:ring-3 focus-visible:ring-ring ${look}`}
    >
      <span className="min-w-0 break-words">{text}</span>
      {isAnswered && isRight && <Check aria-label="Right answer" className="size-5 flex-none" />}
      {isWrong && <X aria-label="Your answer" className="size-5 flex-none" />}
    </button>
  );
}

type ResultProps = { right: number; total: number; onAgain: () => void; children: ReactNode };

function Result({ right, total, onAgain, children }: ResultProps) {
  const title = useRef<HTMLParagraphElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return (
    <div className="text-center">
      <p ref={title} tabIndex={-1} className="outline-none">
        <span className="block font-extrabold text-6xl text-plum tracking-[-0.05em]">
          {right}/{total}
        </span>
        <span className="mt-2 mb-4 block text-balance font-semibold text-lg">
          {quizVerdict(right, total)}
        </span>
      </p>
      {children}
      <Button variant="outline" className={`mt-3 ${mainButton} border-onion`} onClick={onAgain}>
        Play again
      </Button>
    </div>
  );
}
