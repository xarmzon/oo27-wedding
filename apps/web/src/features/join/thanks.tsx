import plum from '@design/oo27-plum.png?w=360&format=avif;webp&as=picture';
import type { JoinForm } from '@oo27/core/public-api';
import { useEffect, useRef } from 'react';
import { HeartBurst } from '../site/heart-burst.tsx';
import { Picture } from '../site/picture.tsx';
import type { Answer } from './answers.ts';

const button =
  'inline-flex min-h-13 w-full items-center justify-center rounded-[14px] px-4 font-bold text-base outline-none focus-visible:ring-3 focus-visible:ring-ring';
const otherButton = `${button} border border-onion text-plum hover:bg-muted`;

export const partyText = (people: number) => (people === 1 ? 'Just me' : `Me + ${people - 1}`);

type Props = {
  /** The latest first. */
  answers: [Answer, ...Answer[]];
  isNew: boolean;
  onChange: (answer: Answer) => void;
  onAdd: () => void;
};

/** Loads with the page, so a guest who comes back sees it straight away. */
export function Thanks({ answers, isNew, onChange, onAdd }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  const [latest] = answers;
  const { name, partySize, whatsappOptIn }: JoinForm = latest.form;
  useEffect(() => {
    if (isNew) title.current?.focus();
  }, [isNew]);
  return (
    <div className="py-2 text-center">
      {isNew && <HeartBurst />}
      <Picture source={plum} alt="" sizes="120px" loading="lazy" className="mx-auto h-auto w-30" />
      <h3
        ref={title}
        tabIndex={-1}
        className="mt-2.5 scroll-mt-24 break-words font-bold text-2xl tracking-[-0.02em] outline-none"
      >
        See you in Akure, {name.trim().split(/\s+/)[0]}!
      </h3>
      <p className="mx-auto mt-1 max-w-sm text-balance text-[15px] text-muted-foreground leading-normal">
        We’ve saved {partySize === 1 ? 'your spot' : `${partySize} spots`}.{' '}
        {whatsappOptIn ? 'Updates will come to your WhatsApp.' : 'Check back here for updates.'} The
        formal invitation follows.
      </p>
      <div className="mt-4.5 grid gap-2.5">
        <a href="/save-the-date.ics" className={`${button} bg-plum text-ivory hover:bg-plum/90`}>
          Add to my calendar
        </a>
        {answers.length === 1 && (
          <button type="button" onClick={() => onChange(latest)} className={otherButton}>
            Change my answer
          </button>
        )}
        <button type="button" onClick={onAdd} className={otherButton}>
          Sign up someone else
        </button>
      </div>
      {answers.length > 1 && (
        <div className="mt-6 text-left">
          <h4 className="font-semibold text-sm">Signed up on this device</h4>
          <ul className="mt-1 divide-y">
            {answers.map((answer) => (
              <li key={answer.id} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0">
                  <span className="block break-words font-semibold text-[15px]">
                    {answer.form.name}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {partyText(answer.form.partySize)}, from {answer.form.fromCity}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onChange(answer)}
                  className="min-h-11 flex-none rounded-lg px-3 font-semibold text-[15px] text-plum-2 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
                >
                  Change<span className="sr-only"> the answer of {answer.form.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
