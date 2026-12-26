import { statusLabels, type Task } from '@oo27/core/board';
import { type TaskStatus, taskStatuses } from '@oo27/core/enums';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  EllipsisIcon,
  HandIcon,
  type LucideIcon,
  PencilIcon,
  SearchCheckIcon,
  Trash2Icon,
  WalletIcon,
} from 'lucide-react';
import type { OpenDialog } from './board-dialogs.tsx';

export const statusIcons: Record<TaskStatus, LucideIcon> = {
  todo: CircleDashedIcon,
  in_progress: CircleDotIcon,
  blocked: HandIcon,
  in_review: SearchCheckIcon,
  done: CircleCheckIcon,
};

export type MoveTask = (task: Task, status: TaskStatus) => void;

/** Goes inside a `DropdownMenuContent`. */
export function MoveItems({ task, move }: { task: Task; move: MoveTask }) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Move to</DropdownMenuLabel>
      {taskStatuses
        .filter((status) => status !== task.status)
        .map((status) => {
          const Icon = statusIcons[status];
          return (
            <DropdownMenuItem key={status} onClick={() => move(task, status)}>
              <Icon />
              {statusLabels[status]}
            </DropdownMenuItem>
          );
        })}
    </DropdownMenuGroup>
  );
}

export function TaskMenu({ task, move, open }: { task: Task; move: MoveTask; open: OpenDialog }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Actions for ${task.title}`} />}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <MoveItems task={task} move={move} />
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => open({ type: 'expense', task })}>
          <WalletIcon />
          Add expense
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => open({ type: 'task', task })}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={() => open({ type: 'delete-task', task })}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
