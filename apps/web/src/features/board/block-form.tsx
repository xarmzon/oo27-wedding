import { blockFormSchema, type Task } from '@oo27/core/board';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { useBoardMutations } from './queries.ts';

/** Closing it without an answer leaves the card where it was. */
export function BlockForm({ task, close }: { task: Task; close: () => void }) {
  const { move } = useBoardMutations();
  const form = useAppForm({
    defaultValues: { waitingFor: '' },
    validators: { onChange: blockFormSchema },
    onSubmit: async ({ value }) => {
      await move.mutateAsync({ task, status: 'blocked', waitingFor: value.waitingFor.trim() });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm
        draft={`card-blocked:${task.id}`}
        title="Move to Blocked"
        description={task.title}
        save="Move to Blocked"
        loadingText="Moving…"
      >
        <form.AppField name="waitingFor">
          {(field) => (
            <field.TextField
              label="What is it waiting for?"
              required
              description="Such as an answer, a payment or another card."
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
