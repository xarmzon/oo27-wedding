import type { PublicCall, PublicInput, PublicOutput } from '@oo27/core/public-api';
import { useRef, useState, useSyncExternalStore } from 'react';
import { NOT_ONLINE, send } from './send.ts';
import { loadTurnstile, provePerson } from './turnstile.ts';

type Fields<Call extends PublicCall> = Omit<PublicInput<Call>, 'turnstile'>;

const never = () => () => {};

/** What every form for guests needs: a check that a person sends it, and the reason when it fails. */
export function useGuestForm(turnstileKey: string) {
  const box = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const isRunning = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

  /** Null when it wasn't sent. `status` then says why. */
  async function sendForm<Call extends PublicCall>(
    call: Call,
    fields: Fields<Call>,
  ): Promise<PublicOutput<Call> | null> {
    if (!box.current) return null;
    setProblem(null);
    try {
      const turnstile = await provePerson(box.current, turnstileKey);
      return await send(call, { ...fields, turnstile } as unknown as PublicInput<Call>);
    } catch (error) {
      // Without a connection the check for robots fails first, and its message would mislead.
      setProblem(navigator.onLine ? (error as Error).message : NOT_ONLINE);
      return null;
    }
  }

  return {
    sendForm,
    /** The browser would send the built page's form itself, and put the answers in the address. */
    inert: !isRunning,
    /** It loads again when the guest sends the form, so a failure here can wait. */
    prepare: () => loadTurnstile().catch(() => {}),
    /** Goes above the button. */
    status: (
      <>
        <div ref={box} className="empty:hidden" />
        {problem && (
          <p role="alert" className="font-semibold text-destructive text-sm">
            {problem}
          </p>
        )}
      </>
    ),
  };
}
