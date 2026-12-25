import {
  canAnonymise,
  confirmSchema,
  confirmWords,
  type DangerAction,
  listCounts,
} from '@oo27/core/danger';
import { formatDay } from '@oo27/core/time';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@oo27/ui/components/alert-dialog';
import { Button } from '@oo27/ui/components/button';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { type DangerZoneData, dangerOptions, useDangerAction } from './queries.ts';

type Step = {
  title: string;
  about: string;
  button: string;
  isReady: boolean;
  question: string;
  warning: string;
  confirm: string;
  loading: string;
};

function stepsFor({ samples, weddingAt }: DangerZoneData): Record<DangerAction, Step> {
  const madeUp = listCounts(samples);
  const isOver = canAnonymise(weddingAt);
  return {
    export: {
      title: 'Export all data',
      about: 'One file with everything here except the photos, for you to keep.',
      button: 'Export',
      isReady: true,
      question: 'Export all data?',
      warning:
        'The file has every guest’s phone number in it. Keep it somewhere private, and don’t send it to anyone.',
      confirm: 'Export all data',
      loading: 'Exporting…',
    },
    purge: {
      title: 'Delete sample data',
      about: madeUp
        ? 'The made-up guests and spending for trying things out. What is real stays.'
        : 'There is no sample data, so there is nothing to delete.',
      button: 'Delete samples',
      isReady: madeUp !== '',
      question: 'Delete all sample data?',
      warning: `This deletes ${madeUp}, all made up. Real guests, your own spending and your content stay. You can’t undo this.`,
      confirm: 'Delete for good',
      loading: 'Deleting…',
    },
    anonymise: {
      title: 'Anonymise guests',
      about: isOver
        ? 'Deletes phone numbers and your notes about guests. Names and wishes stay.'
        : `Deletes phone numbers and your notes about guests. ${
            weddingAt
              ? `You can do this after the wedding, from ${formatDay(new Date(Date.parse(weddingAt) + 86_400_000).toISOString())}.`
              : 'Set the wedding date first.'
          }`,
      button: 'Anonymise',
      isReady: isOver,
      question: 'Anonymise all guests?',
      warning:
        'This deletes every phone number, payment reference and note about a guest, here and in Activity. You won’t be able to message anyone from here, and you can’t undo it. To keep a copy, export all data first.',
      confirm: 'Delete for good',
      loading: 'Deleting…',
    },
  };
}

export function DangerZone() {
  const { data } = useQuery(dangerOptions());
  const [open, setOpen] = useState<DangerAction | null>(null);
  if (!data) return <Skeleton className="h-80 rounded-2xl" />;
  const steps = stepsFor(data);
  return (
    <section className="grid gap-4 rounded-2xl border border-destructive/40 bg-card p-4">
      <h2 className="font-semibold text-destructive">Danger zone</h2>
      <ul className="grid divide-y">
        {(Object.keys(steps) as DangerAction[]).map((action) => {
          const { title, about, button, isReady } = steps[action];
          return (
            <li
              key={action}
              className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6"
            >
              <div>
                <h3 className="font-medium text-sm">{title}</h3>
                <p id={`${action}-about`} className="text-muted-foreground text-sm">
                  {about}
                </p>
              </div>
              <Button
                variant={action === 'export' ? 'outline' : 'destructive'}
                aria-describedby={`${action}-about`}
                disabled={!isReady}
                onClick={() => setOpen(action)}
              >
                {button}
              </Button>
            </li>
          );
        })}
      </ul>
      <AlertDialog open={open !== null} onOpenChange={(isOpen) => !isOpen && setOpen(null)}>
        <AlertDialogContent>
          {open && <Confirm action={open} step={steps[open]} close={() => setOpen(null)} />}
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

type ConfirmProps = { action: DangerAction; step: Step; close: () => void };

function Confirm({ action, step, close }: ConfirmProps) {
  const run = useDangerAction(action);
  const form = useAppForm({
    defaultValues: { word: '' },
    validators: { onChange: confirmSchema(action) },
    onSubmit: async ({ value }) => {
      if (await run(value)) close();
    },
  });
  return (
    <form.AppForm>
      <form.Form className="grid gap-4">
        <AlertDialogHeader>
          <AlertDialogTitle>{step.question}</AlertDialogTitle>
          <AlertDialogDescription>{step.warning}</AlertDialogDescription>
        </AlertDialogHeader>
        <form.AppField name="word">
          {(field) => (
            <field.TextField
              label={`Type “${confirmWords[action]}” to go ahead`}
              required
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </form.AppField>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form.SubmitButton
            variant={action === 'export' ? 'default' : 'destructive'}
            loadingText={step.loading}
          >
            {step.confirm}
          </form.SubmitButton>
        </AlertDialogFooter>
      </form.Form>
    </form.AppForm>
  );
}
