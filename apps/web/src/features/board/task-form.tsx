import {
  doerLabels,
  MOST_STEPS,
  statusLabels,
  type Task,
  taskFormSchema,
  type TaskForm as Values,
} from '@oo27/core/board';
import { expenseSides, type TaskStatus, taskPriorities } from '@oo27/core/enums';
import { optionsOf } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { Button } from '@oo27/ui/components/button';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { PlusIcon, XIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { WithTip } from '../money/with-tip.tsx';
import { useBoardMutations } from './queries.ts';

const doers = [{ value: '', label: 'Not decided yet' }, ...optionsOf(doerLabels)];
const newStep = { id: '', text: '', done: false };

const toForm = (task: Task): Values => ({
  title: task.title,
  details: task.details ?? '',
  side: task.side,
  doer: task.doer ?? '',
  doerName: task.doerName ?? '',
  dueOn: task.dueOn ?? '',
  priority: task.priority,
  status: task.status,
  waitingFor: task.waitingFor ?? '',
  checklist: task.checklist,
});

const empty = (status: TaskStatus): Values => ({
  title: '',
  details: '',
  side: 'wedding',
  doer: '',
  doerName: '',
  dueOn: '',
  priority: 'normal',
  status,
  waitingFor: '',
  checklist: [],
});

type Props = {
  task?: Task;
  /** The column a new card starts in. */
  status?: TaskStatus;
  /** What is still to pay on the card. */
  owedKobo?: number;
  /** The note a new card is made from. */
  note?: { id: string } & Pick<Values, 'title' | 'details'>;
  close: () => void;
};

export function TaskForm({ task, status = 'todo', owedKobo = 0, note, close }: Props) {
  const { save } = useBoardMutations();
  const steps = useRef<HTMLFieldSetElement>(null);
  const [opened] = useState(() => {
    if (task) return toForm(task);
    return note ? { ...empty(status), title: note.title, details: note.details } : empty(status);
  });
  const form = useAppForm({
    defaultValues: opened,
    validators: { onChange: taskFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ id: task?.id, noteId: note?.id, form: value });
      close();
    },
  });
  const addStep = () => {
    form.pushFieldValue('checklist', newStep);
    setTimeout(() => steps.current?.querySelector<HTMLElement>('li:last-child input')?.focus());
  };

  return (
    <form.AppForm>
      <DrawerForm
        draft={task ? `card:${task.id}` : note ? `card-from:${note.id}` : 'card:new'}
        title={task ? 'Edit card' : note ? 'Make a card from this note' : 'Add card'}
        description={
          note ? 'The card takes the place of the note, with every word of it.' : undefined
        }
      >
        <form.AppField name="title">
          {(field) => <field.TextField label="What has to be done?" required />}
        </form.AppField>
        <form.AppField name="details">
          {(field) => <field.TextareaField label="Details" className="min-h-28" />}
        </form.AppField>
        <WithTip
          about="Whose is it?"
          tip="Groom or Bride for what is only for one of you. Wedding for what you share."
        >
          <form.AppField name="side">
            {(field) => (
              <field.ChipsField
                label="Whose is it?"
                required
                options={expenseSides}
                className="capitalize"
              />
            )}
          </form.AppField>
        </WithTip>
        <form.AppField name="doer">
          {(field) => <field.SelectField label="Who does it?" options={doers} />}
        </form.AppField>
        <form.Subscribe selector={({ values }) => values.doer === 'someone_else'}>
          {(isOther) =>
            isOther && (
              <form.AppField name="doerName">
                {(field) => <field.TextField label="Their name" />}
              </form.AppField>
            )
          }
        </form.Subscribe>
        <form.AppField name="dueOn">{(field) => <field.DateField label="Due" />}</form.AppField>
        <form.AppField name="priority">
          {(field) => (
            <field.ChipsField
              label="Priority"
              required
              options={taskPriorities}
              className="capitalize"
            />
          )}
        </form.AppField>
        <form.AppField name="status">
          {(field) => (
            <field.SelectField
              label="Column"
              required
              options={optionsOf(statusLabels)}
              description={
                field.state.value === 'done' && owedKobo > 0
                  ? `${formatNaira(owedKobo)} is still to pay on this card.`
                  : undefined
              }
            />
          )}
        </form.AppField>
        <form.Subscribe selector={({ values }) => values.status === 'blocked'}>
          {(isBlocked) =>
            isBlocked && (
              <form.AppField name="waitingFor">
                {(field) => <field.TextField label="What is it waiting for?" required />}
              </form.AppField>
            )
          }
        </form.Subscribe>
        <form.AppField name="checklist" mode="array">
          {(list) => (
            <fieldset ref={steps} className="grid gap-3">
              <legend className="mb-2 font-medium text-sm">Checklist</legend>
              {list.state.value.length > 0 && (
                <ul className="grid gap-3">
                  {list.state.value.map((_, i) => (
                    <li key={i} className="flex items-start gap-1">
                      <form.AppField name={`checklist[${i}].text`}>
                        {(field) => (
                          <field.TextField
                            label={`Step ${i + 1}`}
                            enterKeyHint="next"
                            onKeyDown={(event) => {
                              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                              event.preventDefault();
                              if (list.state.value.length < MOST_STEPS) addStep();
                            }}
                          />
                        )}
                      </form.AppField>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="mt-7"
                        aria-label={`Remove step ${i + 1}`}
                        onClick={() => list.removeValue(i)}
                      >
                        <XIcon />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {list.state.value.length < MOST_STEPS && (
                <Button variant="outline" className="w-fit" onClick={addStep}>
                  <PlusIcon />
                  Add step
                </Button>
              )}
            </fieldset>
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
