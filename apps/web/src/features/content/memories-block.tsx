import { isOpenOn, memoryFormSchema } from '@oo27/core/content';
import { toPhoto } from '@oo27/core/photos';
import { formatDayTime, toClock, toIsoDay } from '@oo27/core/time';
import { Badge } from '@oo27/ui/components/badge';
import { Button } from '@oo27/ui/components/button';
import { Field, FieldLabel } from '@oo27/ui/components/field';
import { Input } from '@oo27/ui/components/input';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { LockIcon, LockOpenIcon, PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { useUpload } from '../photos/queries.ts';
import { Thumb } from '../photos/thumb.tsx';
import { EditDrawer } from './edit-drawer.tsx';
import { PlaceholderBadge } from './placeholder-badge.tsx';
import { type Item, useSaveMemory } from './queries.ts';
import { VisibleButton } from './visible-button.tsx';

type Memory = Item<'memories'>;

export function MemoriesBlock({ rows }: { rows: Memory[] }) {
  const today = toIsoDay(new Date());
  const [day, setDay] = useState(today);
  const [editing, setEditing] = useState<Memory | null>(null);
  const asOf = day || today;
  const showing = rows.filter(({ visible }) => visible);
  const open = showing.filter(({ unlockAt }) => isOpenOn(unlockAt, asOf)).length;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <Field className="w-48">
          <FieldLabel htmlFor="as-of">Preview as of</FieldLabel>
          <Input
            id="as-of"
            type="date"
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
        </Field>
        <p className="flex min-h-11 items-center text-muted-foreground" aria-live="polite">
          Guests can open {open} of {showing.length}
          {asOf === today ? ' today' : ' on that day'}.
        </p>
      </div>
      <ol className="grid gap-3">
        {rows.map((memory) => {
          const isOpen = isOpenOn(memory.unlockAt, asOf);
          return (
            <li key={memory.id} className="flex items-start gap-4 rounded-2xl border bg-card p-4">
              <Thumb row={memory} />
              <div className="grid min-w-0 flex-1 gap-1 break-words">
                <h3 className="font-semibold">
                  {memory.n}. {memory.title}
                </h3>
                <p className="text-sm">{memory.text}</p>
                <p className="text-muted-foreground text-sm">
                  Opens {formatDayTime(memory.unlockAt)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={isOpen ? 'default' : 'outline'}>
                    {isOpen ? <LockOpenIcon /> : <LockIcon />}
                    {isOpen ? 'Open' : 'Locked'}
                  </Badge>
                  <PlaceholderBadge row={memory} />
                  {!memory.visible && <Badge variant="outline">Hidden</Badge>}
                </div>
              </div>
              <div className="flex max-sm:flex-col">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${memory.title}`}
                  onClick={() => setEditing(memory)}
                >
                  <PencilIcon />
                </Button>
                <VisibleButton kind="memories" row={memory} name={memory.title} />
              </div>
            </li>
          );
        })}
      </ol>
      <EditDrawer open={editing !== null} close={() => setEditing(null)}>
        {editing && <MemoryForm memory={editing} close={() => setEditing(null)} />}
      </EditDrawer>
    </div>
  );
}

function MemoryForm({ memory, close }: { memory: Memory; close: () => void }) {
  const save = useSaveMemory();
  const upload = useUpload('memories');
  const form = useAppForm({
    defaultValues: {
      title: memory.title,
      text: memory.text,
      day: toIsoDay(new Date(memory.unlockAt)),
      time: toClock(memory.unlockAt),
      photo: toPhoto(memory),
    },
    validators: { onChange: memoryFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ id: memory.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`memory:${memory.id}`} title={`Edit memory ${memory.n}`}>
        <form.AppField name="title">
          {(field) => <field.TextField label="Title" required />}
        </form.AppField>
        <form.AppField name="text">
          {(field) => <field.TextareaField label="Memory" required />}
        </form.AppField>
        <form.AppField name="photo">
          {(field) => (
            <field.PhotoField
              label="Photo"
              description="Guests can’t see it before the memory opens."
              upload={upload}
            />
          )}
        </form.AppField>
        <form.AppField name="day">
          {(field) => <field.DateField label="Opens on" required />}
        </form.AppField>
        <form.AppField name="time">
          {(field) => (
            <field.TextField type="time" label="Opens at" required description="Nigerian time." />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
