import { doerText, statusLabels, type Task } from '@oo27/core/board';
import { sideLabels } from '@oo27/core/expenses';
import { formatDay } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import { Checkbox } from '@oo27/ui/components/checkbox';
import {
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@oo27/ui/components/drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { ArrowRightLeftIcon, PencilIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MoneyDialog } from '../money/money-dialogs.tsx';
import type { Money } from '../money/queries.ts';
import type { OpenDialog } from './board-dialogs.tsx';
import { DueText } from './due-text.tsx';
import { useBoardMutations } from './queries.ts';
import { MoveItems, type MoveTask } from './task-menu.tsx';
import { TaskMoney } from './task-money.tsx';

type Props = {
  task: Task;
  money: Money;
  move: MoveTask;
  open: OpenDialog;
  openMoney: (dialog: MoneyDialog) => void;
};

/** The whole card, where steps are ticked without editing it. */
export function TaskView({ task, money, move, open, openMoney }: Props) {
  const { tick } = useBoardMutations();
  const { id, title, details, side, priority, status, waitingFor, checklist, dueOn } = task;
  const doer = doerText(task);
  const steps = checklist.filter(({ done }) => done).length;
  return (
    <>
      <DrawerHeader>
        <DrawerTitle className="break-words">{title}</DrawerTitle>
        <DrawerDescription>
          {statusLabels[status]}
          {task.doneAt && ` since ${formatDay(task.doneAt)}`}
        </DrawerDescription>
      </DrawerHeader>
      <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4">
        {waitingFor && (
          <p className="break-words rounded-xl bg-secondary px-3.5 py-3">
            <span className="font-semibold">Waiting for:</span> {waitingFor}
          </p>
        )}
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <Fact label="Whose is it?">{sideLabels[side]}</Fact>
          <Fact label="Who does it?">{doer ?? 'Not decided yet'}</Fact>
          <Fact label="Due">
            {dueOn ? status === 'done' ? formatDay(dueOn) : <DueText task={task} /> : 'No date'}
          </Fact>
          <Fact label="Priority">
            <span className="capitalize">{priority}</span>
          </Fact>
        </dl>
        <TaskMoney task={task} money={money} open={open} openMoney={openMoney} />
        {details && <p className="whitespace-pre-line break-words">{details}</p>}
        {checklist.length > 0 && (
          <section aria-labelledby="checklist" className="grid gap-1">
            <h3 id="checklist" className="flex justify-between gap-4 font-semibold">
              Checklist
              <span className="font-normal text-muted-foreground text-sm">
                {steps} of {checklist.length} done
              </span>
            </h3>
            <ul>
              {checklist.map((step) => (
                <li key={step.id}>
                  {/* biome-ignore lint/a11y/noLabelWithoutControl: Base UI's checkbox is the control. */}
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5">
                    <Checkbox
                      checked={step.done}
                      onCheckedChange={(done) => tick.mutate({ id, stepId: step.id, done })}
                    />
                    <span
                      className={
                        step.done
                          ? 'min-w-0 break-words text-muted-foreground line-through'
                          : 'min-w-0 break-words'
                      }
                    >
                      {step.text}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <DrawerFooter className="flex-row flex-wrap border-t pt-4">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button className="flex-1" />}>
            <ArrowRightLeftIcon />
            Move to…
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-52">
            <MoveItems task={task} move={move} />
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" onClick={() => open({ type: 'task', task })}>
          <PencilIcon />
          Edit
        </Button>
        <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
      </DrawerFooter>
    </>
  );
}

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="break-words font-medium">{children}</dd>
  </div>
);
