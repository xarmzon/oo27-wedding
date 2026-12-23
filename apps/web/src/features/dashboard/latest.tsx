import { formatAgo, formatDayTime } from '@oo27/core/time';
import { Link, type LinkProps } from '@tanstack/react-router';
import { MessageCircleHeartIcon, ShirtIcon, UserPlusIcon } from 'lucide-react';
import type { Dashboard } from './queries.ts';

type Entry = Dashboard['latest'][number];

const icons = { signup: UserPlusIcon, order: ShirtIcon, wish: MessageCircleHeartIcon };

function describe(entry: Entry): { text: string; link: LinkProps } {
  switch (entry.kind) {
    case 'signup':
      return {
        text: `Signed up: ${entry.people === 1 ? '1 person' : `${entry.people} people`} from ${entry.city}`,
        link: { to: '/admin/guests', search: { q: entry.name } },
      };
    case 'order':
      return {
        text: `Ordered ${entry.qty} × ${entry.package}`,
        link: { to: '/admin/aso-ebi', search: { q: entry.name } },
      };
    case 'wish':
      return {
        text: `Wished: “${entry.message}”`,
        link: { to: '/admin/moderation', search: { tab: 'wishes', status: entry.status } },
      };
  }
}

export function Latest({ entries }: { entries: Entry[] }) {
  if (entries.length === 0) {
    return (
      <p className="py-8 text-center text-muted-foreground">
        Sign-ups, orders and wishes show up here as they come in.
      </p>
    );
  }
  return (
    <ul className="-mx-2 grid gap-x-6 lg:grid-cols-2">
      {entries.map((entry) => {
        const Icon = icons[entry.kind];
        const { text, link } = describe(entry);
        return (
          <li key={entry.id}>
            <Link
              {...link}
              className="flex gap-3 rounded-xl p-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-ring" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 break-words font-medium">{entry.name}</span>
                  <time
                    dateTime={entry.at}
                    title={formatDayTime(entry.at)}
                    className="shrink-0 text-muted-foreground text-xs"
                  >
                    {formatAgo(entry.at)}
                  </time>
                </span>
                <span className="line-clamp-2 break-words text-muted-foreground text-sm">
                  {text}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
