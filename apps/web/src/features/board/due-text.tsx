import { dueState, type Task } from '@oo27/core/board';
import { formatDay, formatDaysLeft, formatShortDay } from '@oo27/core/time';
import { cn } from '@oo27/ui/lib/utils';
import { CalendarIcon, TriangleAlertIcon } from 'lucide-react';

/** When a card is due, in words. Nothing for one without a date, or one that is done. */
export function DueText({ task }: { task: Pick<Task, 'dueOn' | 'status'> }) {
  const now = new Date();
  const state = dueState(task, now);
  if (!task.dueOn || !state) return null;
  const Icon = state === 'overdue' ? TriangleAlertIcon : CalendarIcon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1',
        state === 'overdue' && 'font-semibold text-destructive',
        state === 'soon' && 'font-semibold text-foreground',
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {state === 'overdue' && `Overdue since ${formatShortDay(task.dueOn)}`}
      {state === 'soon' && `Due ${formatDaysLeft(task.dueOn, now)}`}
      {state === 'later' && `Due ${formatDay(task.dueOn)}`}
    </span>
  );
}
