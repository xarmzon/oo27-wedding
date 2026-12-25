import { photoFormSchema } from '@oo27/core/content';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { useSavePhoto } from '../content/queries.ts';
import type { PhotoSlot } from './photo-slots.ts';
import { useUpload } from './queries.ts';

type Props = { slot: PhotoSlot; hint: string; close: () => void };

export function PhotoForm({ slot: { target, id, name, photo }, hint, close }: Props) {
  const save = useSavePhoto();
  const upload = useUpload(target);
  const form = useAppForm({
    defaultValues: { photo },
    validators: { onChange: photoFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ target, id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`photo:${target}:${id ?? ''}`} title={name} description={hint}>
        <form.AppField name="photo">
          {(field) => <field.PhotoField label="Photo" upload={upload} />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
