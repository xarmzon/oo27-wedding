import { doerText, type Task } from '@oo27/core/board';
import type { CardMoney } from '@oo27/core/board-money';
import { sideLabels } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatDay } from '@oo27/core/time';
import { Badge } from '@oo27/ui/components/badge';
import { cn } from '@oo27/ui/lib/utils';
import { Link } from '@tanstack/react-router';
import { ListChecksIcon, UserIcon, WalletIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { OpenDialog } from './board-dialogs.tsx';
import { DueText } from './due-text.tsx';
import { type MoveTask, TaskMenu } from './task-menu.tsx';

type Props = {
  task: Task;
  money: Pick<CardMoney, 'plannedKobo' | 'owedKobo'>;
  move: MoveTask;
  open: OpenDialog;
  isDragged: boolean;
  onDrag: (id: string | null) => void;
};

export const cardId = (id: string) => `card-${id}`;

export function TaskCard({ task, money, move, open, isDragged, onDrag }: Props) {
  const { id, title, side, priority, checklist, waitingFor, doneAt } = task;
  const doer = doerText(task);
  const steps = checklist.filter(({ done }) => done).length;
  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', title);
        onDrag(id);
      }}
      onDragEnd={() => onDrag(null)}
      className={cn(
        'relative grid gap-2 rounded-xl border bg-card p-3 text-sm shadow-xs transition-colors hover:border-ring has-[a:focus-visible]:border-ring has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50 md:cursor-grab',
        isDragged && 'opacity-50',
      )}
    >
      <h3 className="break-words pr-9 font-semibold leading-snug">
        <Link
          id={cardId(id)}
          from="/admin/board"
          to="/admin/board"
          search={(search) => ({ ...search, card: id })}
          resetScroll={false}
          draggable={false}
          className="outline-none after:absolute after:inset-0 after:rounded-xl"
        >
          {title}
        </Link>
      </h3>
      <div className="absolute top-0 right-0.5">
        <TaskMenu task={task} move={move} open={open} />
      </div>
      {waitingFor && (
        <p className="break-words rounded-lg bg-secondary px-2.5 py-1.5">
          <span className="font-semibold">Waiting for:</span> {waitingFor}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-muted-foreground empty:hidden">
        {priority === 'high' && <Badge>High priority</Badge>}
        {priority === 'low' && <Badge variant="outline">Low priority</Badge>}
        {side !== 'wedding' && <Badge variant="secondary">{sideLabels[side]}’s</Badge>}
        <DueText task={task} />
        {doneAt && <span>Done {formatDay(doneAt)}</span>}
        {checklist.length > 0 && (
          <Fact icon={<ListChecksIcon aria-hidden />}>
            {steps} of {checklist.length} done
          </Fact>
        )}
        {money.plannedKobo > 0 && (
          <Fact icon={<WalletIcon aria-hidden />}>
            {money.owedKobo > 0 ? `${formatNaira(money.owedKobo)} to pay` : 'All paid'}
          </Fact>
        )}
        {doer && <Fact icon={<UserIcon aria-hidden />}>{doer}</Fact>}
      </div>
    </article>
  );
}

const Fact = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <span className="inline-flex min-w-0 items-center gap-1 break-words [&>svg]:size-3.5 [&>svg]:shrink-0">
    {icon}
    <span className="min-w-0">{children}</span>
  </span>
);
