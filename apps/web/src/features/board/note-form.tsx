import { type Note, noteFormSchema } from '@oo27/core/board';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { useBoardMutations } from './queries.ts';

export function NoteForm({ note, close }: { note?: Note; close: () => void }) {
  const { saveNote } = useBoardMutations();
  const form = useAppForm({
    defaultValues: { text: note?.text ?? '', pinned: note?.pinned ?? false },
    validators: { onChange: noteFormSchema },
    onSubmit: async ({ value }) => {
      await saveNote.mutateAsync({ id: note?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm
        draft={note ? `note:${note.id}` : 'note:new'}
        title={note ? 'Edit note' : 'Write a note'}
      >
        <form.AppField name="text">
          {(field) => (
            <field.TextareaField
              label="Note"
              required
              className="min-h-60"
              description="The first line is shown as its heading."
            />
          )}
        </form.AppField>
        <form.AppField name="pinned">
          {(field) => <field.SwitchField label="Pin to the top" />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
