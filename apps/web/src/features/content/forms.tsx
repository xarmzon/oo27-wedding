import {
  colourFormSchema,
  faqFormSchema,
  type ListKind,
  momentFormSchema,
  noteFormSchema,
  squadFormSchema,
  storyFormSchema,
} from '@oo27/core/content';
import { toPhoto } from '@oo27/core/photos';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { useUpload } from '../photos/queries.ts';
import { type Item, useSaveItem } from './queries.ts';

type Props<Kind extends ListKind> = { row: Item<Kind> | undefined; close: () => void };

const title = (row: object | undefined, noun: string) => `${row ? 'Edit' : 'Add'} ${noun}`;

export function StoryForm({ row, close }: Props<'story'>) {
  const save = useSaveItem();
  const upload = useUpload('story');
  const form = useAppForm({
    defaultValues: {
      eyebrow: row?.eyebrow ?? '',
      title: row?.title ?? '',
      text: row?.text ?? '',
      photo: toPhoto(row),
    },
    validators: { onChange: storyFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'story', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`story:${row?.id ?? 'new'}`} title={title(row, 'milestone')}>
        <form.AppField name="eyebrow">
          {(field) => (
            <field.TextField
              label="When or where"
              required
              description="The small line above the title."
            />
          )}
        </form.AppField>
        <form.AppField name="title">
          {(field) => <field.TextField label="Title" required />}
        </form.AppField>
        <form.AppField name="text">
          {(field) => <field.TextareaField label="Story" required rows={8} />}
        </form.AppField>
        <form.AppField name="photo">
          {(field) => <field.PhotoField label="Photo" upload={upload} />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function MomentForm({ row, close }: Props<'moments'>) {
  const save = useSaveItem();
  const upload = useUpload('moments');
  const form = useAppForm({
    defaultValues: { caption: row?.caption ?? '', photo: toPhoto(row) },
    validators: { onChange: momentFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'moments', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`moments:${row?.id ?? 'new'}`} title={title(row, 'moment')}>
        <form.AppField name="caption">
          {(field) => <field.TextField label="Caption" required />}
        </form.AppField>
        <form.AppField name="photo">
          {(field) => <field.PhotoField label="Photo" upload={upload} />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function SquadForm({ row, close }: Props<'squad'>) {
  const save = useSaveItem();
  const upload = useUpload('squad');
  const form = useAppForm({
    defaultValues: {
      role: row?.role ?? '',
      name: row?.name ?? '',
      line: row?.line ?? '',
      visible: row?.visible ?? true,
      photo: toPhoto(row),
    },
    validators: { onChange: squadFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'squad', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`squad:${row?.id ?? 'new'}`} title={title(row, 'person')}>
        <form.AppField name="name">
          {(field) => <field.TextField label="Name" required />}
        </form.AppField>
        <form.AppField name="role">
          {(field) => <field.TextField label="Role" required />}
        </form.AppField>
        <form.AppField name="line">
          {(field) => <field.TextareaField label="A line about them" required />}
        </form.AppField>
        <form.AppField name="photo">
          {(field) => <field.PhotoField label="Photo" upload={upload} />}
        </form.AppField>
        <form.AppField name="visible">
          {(field) => <field.SwitchField label="Show on the site" />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function FaqForm({ row, close }: Props<'faq'>) {
  const save = useSaveItem();
  const form = useAppForm({
    defaultValues: {
      question: row?.question ?? '',
      answer: row?.answer ?? '',
      visible: row?.visible ?? true,
    },
    validators: { onChange: faqFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'faq', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`faq:${row?.id ?? 'new'}`} title={title(row, 'question')}>
        <form.AppField name="question">
          {(field) => <field.TextField label="Question" required />}
        </form.AppField>
        <form.AppField name="answer">
          {(field) => (
            <field.TextareaField
              label="Answer"
              description="Guests can tap phone numbers, and links that start with https://."
              required
              rows={6}
            />
          )}
        </form.AppField>
        <form.AppField name="visible">
          {(field) => <field.SwitchField label="Show on the site" />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function ColourForm({ row, close }: Props<'colours'>) {
  const save = useSaveItem();
  const form = useAppForm({
    defaultValues: {
      role: row?.role ?? '',
      name: row?.name ?? '',
      hexes: row?.hexes ?? ['#D8BE93'],
    },
    validators: { onChange: colourFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'colours', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`colours:${row?.id ?? 'new'}`} title={title(row, 'colour')}>
        <form.AppField name="role">
          {(field) => <field.TextField label="Who wears it" required />}
        </form.AppField>
        <form.AppField name="name">
          {(field) => <field.TextField label="Colour name" required />}
        </form.AppField>
        <form.AppField name="hexes" mode="array">
          {(field) => <field.ColoursField label="Colours, up to 2" max={2} />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function NoteForm({ row, close }: Props<'notes'>) {
  const save = useSaveItem();
  const form = useAppForm({
    defaultValues: { text: row?.text ?? '', visible: row?.visible ?? true },
    validators: { onChange: noteFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'notes', id: row?.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`notes:${row?.id ?? 'new'}`} title={title(row, 'note')}>
        <form.AppField name="text">
          {(field) => (
            <field.TextareaField
              label="Note"
              required
              description="If it is in Yoruba, check the accents and dots."
            />
          )}
        </form.AppField>
        <form.AppField name="visible">
          {(field) => <field.SwitchField label="Show on the site" />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
