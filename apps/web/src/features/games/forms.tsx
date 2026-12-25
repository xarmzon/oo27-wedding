import { likelyFormSchema, predictionFormSchema, quizFormSchema } from '@oo27/core/content';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { type Item, useSaveItem } from '../content/queries.ts';

type Props<Kind extends 'quiz' | 'likely' | 'predictions'> = {
  row: Item<Kind> | undefined;
  close: () => void;
};

const title = (row: object | undefined) => `${row ? 'Edit' : 'Add'} question`;

export function QuizForm({ row, close }: Props<'quiz'>) {
  const save = useSaveItem();
  const form = useAppForm({
    defaultValues: {
      question: row?.question ?? '',
      options: row?.options ?? ['', '', ''],
      correctIndex: row?.correctIndex ?? -1,
      feedback: row?.feedback ?? '',
    },
    validators: { onChange: quizFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'quiz', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`quiz:${row?.id ?? 'new'}`} title={title(row)}>
        <form.AppField name="question">
          {(field) => <field.TextField label="Question" required />}
        </form.AppField>
        <form.AppField name="options" mode="array">
          {(field) => (
            <field.OptionsField
              label="Answers"
              description="Mark the right one. Guests see them in a random order."
              min={2}
              max={4}
              rightName="correctIndex"
            />
          )}
        </form.AppField>
        <form.AppField name="feedback">
          {(field) => (
            <field.TextareaField
              label="After they answer"
              required
              description="Guests see this whether they were right or wrong."
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function LikelyForm({ row, close }: Props<'likely'>) {
  const save = useSaveItem();
  const form = useAppForm({
    defaultValues: { question: row?.question ?? '…' },
    validators: { onChange: likelyFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'likely', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`likely:${row?.id ?? 'new'}`} title={title(row)}>
        <form.AppField name="question">
          {(field) => (
            <field.TextField
              label="Who’s more likely to…"
              required
              description="Finish the sentence, such as “…be late to church?”"
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function PredictionForm({
  row,
  close,
  keepAll,
}: Props<'predictions'> & { keepAll: boolean }) {
  const save = useSaveItem();
  const form = useAppForm({
    defaultValues: { question: row?.question ?? '', options: row?.options ?? ['', '', ''] },
    validators: { onChange: predictionFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'predictions', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`predictions:${row?.id ?? 'new'}`} title={title(row)}>
        <form.AppField name="question">
          {(field) => <field.TextField label="Question" required />}
        </form.AppField>
        <form.AppField name="options" mode="array">
          {(field) => (
            <field.OptionsField
              label="Answers"
              description={
                keepAll
                  ? 'You can fix the wording or add one. None can be removed now, because guests have voted or the answer is set.'
                  : undefined
              }
              min={2}
              max={4}
              keepAll={keepAll}
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
