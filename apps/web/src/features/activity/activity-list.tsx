import { actionLabels, activityAreas } from '@oo27/core/activity';
import { daysUntil, formatLongDay, toClock, toIsoDay } from '@oo27/core/time';
import { ChevronRightIcon } from 'lucide-react';
import type { Entry } from './queries.ts';

export const areaName = (area: string) => activityAreas[area as keyof typeof activityAreas] ?? area;

/** `Reserved → Paid` says it all, so nobody has to open the entry for it. */
function whatHappened({ action, details: [first] }: Entry) {
  const label = actionLabels[action] ?? 'Changed';
  if (action === 'status' && first) return `${first.before} → ${first.after}`;
  if (action === 'payment' && first) return `${first.after} received`;
  return label;
}

function dayName(at: string) {
  const days = daysUntil(at);
  if (days === 0) return 'Today';
  return days === -1 ? 'Yesterday' : formatLongDay(at);
}

type Props = { entries: Entry[]; open: (entry: Entry) => void };

export function ActivityList({ entries, open }: Props) {
  const days = [...new Set(entries.map(({ at }) => toIsoDay(new Date(at))))].map((day) =>
    entries.filter(({ at }) => toIsoDay(new Date(at)) === day),
  );
  return days.map((ofDay) => (
    <section key={ofDay[0]?.id} className="grid gap-3">
      <h2 className="font-semibold text-lg">{dayName(ofDay[0]?.at ?? '')}</h2>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
        {ofDay.map((entry) => (
          <li key={entry.id}>
            {entry.details.length > 0 ? (
              <button
                type="button"
                onClick={() => open(entry)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <Line entry={entry} />
                <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              </button>
            ) : (
              <div className="flex items-center gap-3 py-3 pr-12 pl-4">
                <Line entry={entry} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  ));
}

function Line({ entry }: { entry: Entry }) {
  return (
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="flex items-baseline justify-between gap-4">
        <span className="line-clamp-2 min-w-0 break-words font-medium">{entry.name}</span>
        <time dateTime={entry.at} className="shrink-0 text-muted-foreground text-sm tabular-nums">
          {toClock(entry.at)}
        </time>
      </span>
      <span className="text-sm">
        {whatHappened(entry)}{' '}
        <span className="text-muted-foreground">in {areaName(entry.area)}</span>
      </span>
      <span className="break-all text-muted-foreground text-sm">{entry.actor}</span>
    </span>
  );
}
