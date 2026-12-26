import type { Game } from '@oo27/core/enums';
import { formatClock } from '@oo27/core/play';
import { isPossibleScore, nicknameFormSchema } from '@oo27/core/public-api';
import { Button } from '@oo27/ui/components/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@oo27/ui/components/dialog';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useGuestForm } from '../site/use-guest-form.tsx';
import { mainButton, smallButton } from './game-card.tsx';
import { deviceId, keepPlayer, keepScore, usePlayers } from './player.ts';
import { scoresQuery } from './score-query.ts';

/** Long enough to see the hearts and the finished game first. */
const WAIT = 1200;
/** More names than this would bury the rest. */
const NAMES = 5;

type Props = {
  game: Game;
  value: number;
  /** How many questions a quiz has. */
  total: number;
  turnstileKey: string;
  onSaved: () => void;
};

/**
 * Puts a finished game on the leaderboard. A family can share a phone, so it always asks who
 * played: with a nickname the first time, and one tap after that.
 */
export function SaveScore({ game, value, total, turnstileKey, onSaved }: Props) {
  const { sendForm, status, prepare } = useGuestForm(turnstileKey);
  const queryClient = useQueryClient();
  const players = usePlayers();
  const [isAsking, setIsAsking] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ nickname: string; place: number | null }>();
  const result = useRef<HTMLParagraphElement>(null);
  // The button that was just used is gone.
  useEffect(() => {
    if (saved) result.current?.focus({ preventScroll: true });
  }, [saved]);
  const isPossible = isPossibleScore(game, value, total);
  const isFirst = players.length === 0;

  const save = async (typed: string) => {
    const nickname = players.find((name) => name.toLowerCase() === typed.toLowerCase()) ?? typed;
    setSending(nickname);
    const answer = await sendForm('sendScore', { game, value, nickname, device: deviceId() });
    setSending(null);
    if (!answer) return;
    keepPlayer(nickname);
    keepScore({ id: answer.id });
    setSaved({ nickname, place: answer.place });
    setIsAsking(false);
    onSaved();
    queryClient.invalidateQueries({ queryKey: scoresQuery(game).queryKey });
  };

  const latest = useRef(prepare);
  latest.current = prepare;
  const [asksAlone] = useState(isPossible && isFirst);
  useEffect(() => {
    latest.current();
    if (!asksAlone) return;
    const timer = setTimeout(() => setIsAsking(true), WAIT);
    return () => clearTimeout(timer);
  }, [asksAlone]);

  if (!isPossible) return null;
  return (
    <div className="grid gap-3">
      {saved ? (
        <p ref={result} tabIndex={-1} className="break-words text-[15px] outline-none">
          <SavedText {...saved} />
        </p>
      ) : isFirst ? (
        <Button className={mainButton} onClick={() => setIsAsking(true)}>
          Add my score to the leaderboard
        </Button>
      ) : (
        <fieldset disabled={sending !== null} className="grid gap-2.5 rounded-2xl border p-4">
          <legend className="px-2 font-semibold text-[15px]">Who played?</legend>
          <div className="flex flex-wrap justify-center gap-2">
            {players.slice(0, NAMES).map((nickname) => (
              <Button
                key={nickname}
                className="h-auto min-h-11 max-w-full whitespace-normal break-words rounded-full px-5 text-base"
                onClick={() => save(nickname)}
              >
                {nickname}
              </Button>
            ))}
            <Button variant="outline" className={smallButton} onClick={() => setIsAsking(true)}>
              Someone else
            </Button>
          </div>
          <p role="status" className="text-[13px] text-muted-foreground">
            {sending
              ? `Adding the score for ${sending}…`
              : 'Tap a name to put this score on the leaderboard.'}
          </p>
        </fieldset>
      )}
      {!isAsking && status}
      <Dialog open={isAsking} onOpenChange={setIsAsking}>
        <DialogContent
          showCloseButton={false}
          finalFocus={() => result.current ?? true}
          className="rounded-3xl p-6 text-center"
        >
          <NicknameForm result={resultText(game, value, total)} status={status} onSend={save} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

const SavedText = ({ nickname, place }: { nickname: string; place: number | null }) =>
  place ? (
    <>
      <strong>{nickname}</strong> is number {place} on the leaderboard.
    </>
  ) : (
    <>
      Saved for <strong>{nickname}</strong>. Play again to reach the top 10!
    </>
  );

function resultText(game: Game, value: number, total: number) {
  if (game === 'quiz') return `You got ${value} of ${total} right!`;
  if (game === 'puzzle') return `You rebuilt the photo in ${value} moves!`;
  return `You found every pair in ${formatClock(value)}!`;
}

type FormProps = {
  result: string;
  status: ReactNode;
  onSend: (nickname: string) => Promise<void>;
};

function NicknameForm({ result, status, onSend }: FormProps) {
  const form = useAppForm({
    defaultValues: { nickname: '' },
    validators: { onChange: nicknameFormSchema },
    onSubmit: ({ value }) => onSend(value.nickname.trim()),
  });
  return (
    <form.AppForm>
      <form.Form className="grid gap-4">
        <div>
          <DialogTitle className="text-balance font-bold text-2xl leading-tight tracking-[-0.03em]">
            {result}
          </DialogTitle>
          <DialogDescription className="mt-1.5 text-[15px]">
            Add a nickname so everyone sees your score.
          </DialogDescription>
        </div>
        <div className="text-left">
          <form.AppField name="nickname">
            {(field) => (
              <field.TextField
                label="Nickname"
                required
                maxLength={20}
                autoComplete="nickname"
                className="h-12.5 rounded-[14px] px-4 md:text-base"
              />
            )}
          </form.AppField>
        </div>
        {status}
        <div className="grid gap-1.5">
          <form.SubmitButton loadingText="Adding your score…" className={mainButton}>
            Add me to the leaderboard
          </form.SubmitButton>
          <DialogClose render={<Button variant="ghost" className="h-12 w-full text-base" />}>
            Not now
          </DialogClose>
        </div>
      </form.Form>
    </form.AppForm>
  );
}
