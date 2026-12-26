import { statusLabels } from '@oo27/core/board';
import { buttonVariants } from '@oo27/ui/components/button';
import { Link } from '@tanstack/react-router';
import { DueText } from '../board/due-text.tsx';
import type { Dashboard } from './queries.ts';

const MOST = 5;

export function Due({ tasks }: { tasks: Dashboard['due'] }) {
  return (
    <div className="grid justify-items-start gap-3">
      {tasks.length === 0 ? (
        <p className="text-muted-foreground">Nothing is due this week.</p>
      ) : (
        <ul className="grid w-full divide-y">
          {tasks.slice(0, MOST).map((task) => (
            <li key={task.id}>
              <Link
                to="/admin/board"
                search={{ card: task.id }}
                className="-mx-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 rounded-lg px-2 py-2 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="min-w-0 break-words font-medium">{task.title}</span>
                <span className="flex flex-wrap gap-x-3 text-muted-foreground text-sm">
                  {statusLabels[task.status]}
                  <DueText task={task} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link to="/admin/board" className={buttonVariants({ variant: 'outline' })}>
        {tasks.length > MOST ? `Open the board, ${tasks.length - MOST} more due` : 'Open the board'}
      </Link>
    </div>
  );
}
