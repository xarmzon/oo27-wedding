import { type JoinForm, joinFormSchema } from '@oo27/core/public-api';
import { Button } from '@oo27/ui/components/button';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, useSyncExternalStore } from 'react';
import { send } from '../site/send.ts';
import { loadTurnstile, provePerson } from '../site/turnstile.ts';
import { setGoing } from '../site/use-live.ts';
import type { Answer } from './answers.ts';
import { partyText } from './thanks.tsx';

const empty: JoinForm = {
  name: '',
  phone: '',
  partySize: 1,
  fromCity: '',
  whatsappOptIn: true,
};
const input = 'h-12.5 rounded-[14px] px-4 md:text-base';

const never = () => () => {};

type Props = {
  fromOptions: string[];
  maxParty: number;
  turnstileKey: string;
  /** The answer to change, or null for a new guest. */
  answer: Answer | null;
  /** Someone else already signed up on this phone. */
  isAnother: boolean;
  onBack: () => void;
  onDone: (answer: Answer) => void;
};

export function JoinFields(props: Props) {
  const { fromOptions, maxParty, turnstileKey, answer, isAnother, onBack, onDone } = props;
  // The browser would send the built page's form itself, and put the answers in the address.
  const isRunning = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const queryClient = useQueryClient();
  const box = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const form = useAppForm({
    defaultValues: answer?.form ?? empty,
    validators: { onChange: joinFormSchema },
    onSubmit: async ({ value }) => {
      if (!box.current) return;
      setProblem(null);
      try {
        const turnstile = await provePerson(box.current, turnstileKey);
        const { id, going } = await send('join', { ...value, id: answer?.id, turnstile });
        setGoing(queryClient, going);
        onDone({ id, form: value });
      } catch (error) {
        setProblem((error as Error).message);
      }
    },
  });
  return (
    <div inert={!isRunning} className="[[data-joined]_&]:invisible">
      <form.AppForm>
        <form.Form
          className="grid gap-4"
          // It loads again when the guest sends the form, so a failure here can wait.
          onFocus={() => loadTurnstile().catch(() => {})}
        >
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label="Your name"
                required
                placeholder="e.g. Tolu Adeyemi"
                autoComplete="name"
                className={input}
              />
            )}
          </form.AppField>
          <form.AppField name="partySize">
            {(field) => (
              <field.StepperField
                label="How many of you?"
                min={1}
                max={maxParty}
                format={partyText}
              />
            )}
          </form.AppField>
          <form.AppField name="fromCity">
            {(field) => <field.ChipsField label="Coming from" required options={fromOptions} />}
          </form.AppField>
          <form.AppField name="whatsappOptIn">
            {(field) => (
              <field.SwitchField
                label="WhatsApp updates"
                description="Memory unlocks, the invitation, the live link"
                size="lg"
                className="w-full cursor-pointer rounded-2xl border bg-background px-4 py-3.5 text-[15px] has-data-checked:border-border has-data-checked:bg-background"
              />
            )}
          </form.AppField>
          <form.Subscribe selector={({ values }) => values.whatsappOptIn}>
            {(wantsUpdates) =>
              wantsUpdates && (
                <form.AppField name="phone">
                  {(field) => (
                    <field.TextField
                      label="WhatsApp number"
                      required
                      type="tel"
                      placeholder="0803 000 0000"
                      autoComplete="tel"
                      className={input}
                    />
                  )}
                </form.AppField>
              )
            }
          </form.Subscribe>
          <div ref={box} className="empty:hidden" />
          {problem && (
            <p role="alert" className="font-semibold text-destructive text-sm">
              {problem}
            </p>
          )}
          <form.SubmitButton
            loadingText="Saving your spot…"
            className="h-13 w-full rounded-[14px] font-bold text-base"
          >
            {answer ? 'Save my answer' : 'Count me in'}
          </form.SubmitButton>
          {isAnother && (
            <Button
              variant="ghost"
              className="-mt-1.5 h-12 w-full rounded-[14px] text-base"
              onClick={onBack}
            >
              Go back
            </Button>
          )}
          <p className="-mt-1.5 text-center text-[13px] text-muted-foreground">
            This isn’t the formal invitation. It just helps us plan.
          </p>
        </form.Form>
      </form.AppForm>
    </div>
  );
}
