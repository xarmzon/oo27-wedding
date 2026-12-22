import { reviewKinds, termFormSchema } from '@oo27/core/moderation';
import { Button } from '@oo27/ui/components/button';
import { FieldLabel } from '@oo27/ui/components/field';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { Switch } from '@oo27/ui/components/switch';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { useQuery } from '@tanstack/react-query';
import { XIcon } from 'lucide-react';
import { rulesOptions, useRuleMutations } from './queries.ts';

const labels = {
  wishes: 'Check wishes before they show',
  songs: 'Check songs before they show',
};

export function RulesTab() {
  const { data } = useQuery(rulesOptions());
  const { remove, setModes } = useRuleMutations();
  if (!data) return <Skeleton className="h-96 rounded-2xl" />;
  const { modes, terms } = data;

  return (
    <div className="grid max-w-2xl gap-4">
      <section className="grid gap-2 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Approval</h2>
        <p className="text-muted-foreground text-sm">
          When this is off, new ones show on the site straight away and you can hide them later.
        </p>
        {reviewKinds.map((kind) => (
          <FieldLabel
            key={kind}
            className="min-h-11 w-full items-center justify-between has-data-checked:bg-transparent"
          >
            {labels[kind]}
            <Switch
              checked={modes[kind] === 'pre'}
              onCheckedChange={(checked) =>
                setModes.mutate({ ...modes, [kind]: checked ? 'pre' : 'post' })
              }
            />
          </FieldLabel>
        ))}
      </section>
      <section className="grid gap-3 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Banned words</h2>
        <p className="text-muted-foreground text-sm">
          Wishes and songs with one of these are flagged for you to check. Nicknames with one are
          hidden from the leaderboard.
        </p>
        <TermForm />
        {terms.length === 0 ? (
          <p className="text-muted-foreground text-sm">No banned words yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {terms.map((term) => (
              <li
                key={term.id}
                className="flex min-w-0 items-center rounded-full border bg-background pl-4"
              >
                <span className="min-w-0 break-words">{term.term}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label={`Allow ${term.term}`}
                  onClick={() => remove.mutate(term)}
                >
                  <XIcon />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function TermForm() {
  const { add } = useRuleMutations();
  const form = useAppForm({
    defaultValues: { term: '' },
    validators: { onChange: termFormSchema },
    onSubmit: async ({ value }) => {
      await add.mutateAsync(value.term).then(
        () => form.reset(),
        () => {},
      );
    },
  });
  return (
    <form.AppForm>
      <form.Form className="grid gap-3">
        <form.AppField name="term">
          {(field) => (
            <field.TextField
              label="Word or phrase"
              required
              autoComplete="off"
              description="Whole words only, so “ass” doesn’t catch “class”."
            />
          )}
        </form.AppField>
        <form.SubmitButton className="justify-self-start" loadingText="Adding…">
          Add word
        </form.SubmitButton>
      </form.Form>
    </form.AppForm>
  );
}
