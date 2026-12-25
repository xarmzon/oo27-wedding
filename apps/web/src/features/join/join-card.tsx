import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { isNear } from '../site/is-near.ts';
import { type Answer, keepAnswer, noAnswers, onAnswers, readAnswers } from './answers.ts';
import type { JoinFields as Fields } from './join-fields.tsx';
import { Thanks } from './thanks.tsx';

export const SECTION = 'rsvp';

// The built page already shows the form. Its code is heavy, so it only loads when it's needed.
const JoinFields: typeof Fields = import.meta.env.SSR
  ? (await import('./join-fields.tsx')).JoinFields
  : (lazy(async () => {
      await isNear(SECTION);
      return { default: (await import('./join-fields.tsx')).JoinFields };
    }) as unknown as typeof Fields);

type Props = { fromOptions: string[]; maxParty: number; turnstileKey: string };

export function JoinCard(props: Props) {
  const answers = useSyncExternalStore(onAnswers, readAnswers, () => noAnswers);
  const [latest, ...others] = answers;
  /** The answer being changed, or `new` for one more guest. */
  const [open, setOpen] = useState<Answer | 'new' | null>(null);
  const [isNew, setIsNew] = useState(false);
  // splash-script.tsx hid the form of a guest who already answered. From here on, this decides.
  useEffect(() => {
    delete document.documentElement.dataset.joined;
  }, []);

  const show = (next: typeof open) => {
    setIsNew(false);
    setOpen(next);
  };
  const changing = open === 'new' ? null : open;
  return (
    <div className="relative rounded-3xl bg-card px-4.5 py-5.5 text-foreground shadow-card">
      {latest && !open ? (
        <Thanks
          answers={[latest, ...others]}
          isNew={isNew}
          onChange={show}
          onAdd={() => show('new')}
        />
      ) : (
        <Suspense
          fallback={
            <p role="status" className="grid min-h-120 place-items-center text-muted-foreground">
              Getting the form…
            </p>
          }
        >
          <JoinFields
            {...props}
            key={changing?.id ?? 'new'}
            answer={changing}
            isAnother={latest !== undefined}
            onBack={() => show(null)}
            onDone={(next) => {
              keepAnswer(next, changing?.id);
              setIsNew(true);
              setOpen(null);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
