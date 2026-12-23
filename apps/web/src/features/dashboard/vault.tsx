import { daysUntil, formatDay } from '@oo27/core/time';
import { Link } from '@tanstack/react-router';
import { LockIcon, LockOpenIcon } from 'lucide-react';
import type { Dashboard } from './queries.ts';

const SOON = 7;

function stateOf({ unlockAt, hasPhoto }: Dashboard['vault'][number]) {
  const isOpen = Date.parse(unlockAt) <= Date.now();
  const days = daysUntil(unlockAt);
  const when = isOpen
    ? `Open since ${formatDay(unlockAt)}`
    : days <= SOON
      ? `Opens ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}`
      : `Opens ${formatDay(unlockAt)}`;
  return { isOpen, when, isUrgent: !isOpen && days < SOON && !hasPhoto };
}

export function Vault({ memories }: { memories: Dashboard['vault'] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {memories.map((memory) => {
        const { isOpen, when, isUrgent } = stateOf(memory);
        const Icon = isOpen ? LockOpenIcon : LockIcon;
        return (
          <li key={memory.id} className="min-w-0">
            <Link
              to="/admin/content/$block"
              params={{ block: 'memories' }}
              className={`grid h-full content-start gap-1 rounded-xl border p-3 text-sm outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${isUrgent ? 'border-amber-500 bg-amber-50 text-amber-950' : isOpen ? 'bg-secondary' : ''}`}
            >
              <Icon aria-hidden className="size-5" />
              <span className="break-words font-medium">{memory.title}</span>
              <span className={isUrgent ? '' : 'text-muted-foreground'}>{when}</span>
              {!memory.hasPhoto && (
                <span className={isUrgent ? 'font-semibold' : 'text-muted-foreground'}>
                  {isUrgent ? 'Add its photo now' : 'No photo yet'}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
