import { changeAreas, settingNames } from '@oo27/core/publish';
import { formatDayTime, toClock } from '@oo27/core/time';
import { Badge } from '@oo27/ui/components/badge';
import { Button, buttonVariants } from '@oo27/ui/components/button';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import {
  CircleCheckIcon,
  ExternalLinkIcon,
  LoaderCircleIcon,
  RocketIcon,
  TriangleAlertIcon,
  UnplugIcon,
} from 'lucide-react';
import { type PublishStatus, publishOptions, usePublish } from './queries.ts';

const builds =
  'https://dash.cloudflare.com/?to=/:account/workers/services/view/oo27-wedding/production/builds';

type Change = PublishStatus['changes'][number];
const SHOWN = 6;

export function PublishPage() {
  const { data } = useQuery({ ...publishOptions(), throwOnError: true });
  if (!data) return <Skeleton className="h-96 max-w-3xl rounded-2xl" />;
  return (
    <div className="grid max-w-3xl gap-6">
      <Status status={data} />
      <Changes changes={data.changes} isBuilding={data.state === 'building'} />
      <History history={data.history} />
    </div>
  );
}

const changesText = (count: number) => `${count} ${count === 1 ? 'change' : 'changes'}`;

function describe({ changes, history, state, liveAt, isConnected }: PublishStatus) {
  const [last] = history;
  if (!isConnected) {
    return {
      icon: UnplugIcon,
      title: 'Publishing isn’t set up here',
      text: 'Your changes are saved. You can publish them from the admin on the live site.',
    };
  }
  if (state === 'building' && last) {
    return {
      icon: LoaderCircleIcon,
      title: 'Publishing…',
      text: `Started at ${toClock(last.at)}. It usually takes about 2 minutes, and you can leave this page.`,
    };
  }
  if (state === 'late' && last) {
    return {
      icon: TriangleAlertIcon,
      title: 'The last publish didn’t go live',
      text: `It started on ${formatDayTime(last.at)}. The site still works and shows the older version. Try again, or see what went wrong in Cloudflare.`,
    };
  }
  if (changes.length > 0) {
    return {
      icon: RocketIcon,
      title: `${changesText(changes.length)} to publish`,
      text: liveAt
        ? `Guests see the site as it was on ${formatDayTime(liveAt)}.`
        : 'Guests see the first version of the site, before any of your changes.',
    };
  }
  return {
    icon: CircleCheckIcon,
    title: 'Everything is live',
    text: liveAt
      ? `Guests see the site as it was on ${formatDayTime(liveAt)}.`
      : 'You haven’t changed anything yet.',
  };
}

function Status({ status }: { status: PublishStatus }) {
  const publish = usePublish();
  const { icon: Icon, title, text } = describe(status);
  const isBuilding = status.state === 'building';
  const canPublish =
    status.isConnected && !isBuilding && (status.changes.length > 0 || status.state === 'late');

  return (
    <section className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
      <div role="status" className="flex gap-3">
        <Icon
          aria-hidden
          className={`mt-0.5 size-6 shrink-0 text-primary ${isBuilding ? 'motion-safe:animate-spin' : ''}`}
        />
        <div className="grid min-w-0 gap-1">
          <h2 className="font-semibold text-lg">{title}</h2>
          <p className="text-muted-foreground">{text}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {canPublish && (
          <Button disabled={publish.isPending} onClick={() => publish.mutate()}>
            {publish.isPending ? 'Starting…' : 'Publish now'}
          </Button>
        )}
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'outline' })}
        >
          View site
          <ExternalLinkIcon />
        </a>
        {status.state === 'late' && (
          <a
            href={builds}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: 'outline' })}
          >
            See builds in Cloudflare
            <ExternalLinkIcon />
          </a>
        )}
      </div>
    </section>
  );
}

const actionLabels: Record<string, string> = {
  create: 'Added',
  update: 'Edited',
  delete: 'Deleted',
  restore: 'Brought back',
  hide: 'Hidden',
  show: 'Shown',
  reorder: 'Changed',
  reveal: 'Answer revealed',
};

const areaOf = ({ area }: Change) => changeAreas[area as keyof typeof changeAreas];

function nameOf({ area, action, name }: Change) {
  if (action === 'reorder') return 'The order';
  if (area === 'setting') return settingNames[name ?? ''] ?? 'A setting';
  if (area === 'puzzle_image') return `Photo ${name}`;
  return name;
}

function Changes({ changes, isBuilding }: { changes: Change[]; isBuilding: boolean }) {
  if (changes.length === 0) return null;
  const areas = [...new Set(changes.map(areaOf))].map((area) => ({
    area,
    items: changes.filter((change) => areaOf(change) === area),
  }));
  return (
    <section className="grid gap-3">
      <h2 className="font-semibold text-lg">
        {isBuilding ? 'Waiting for the next publish' : 'What will change'}
      </h2>
      <div className="grid gap-3">
        {areas.map(({ area, items }) => (
          <section key={area} className="grid gap-2 rounded-2xl border bg-card p-4">
            <h3 className="font-semibold">{area}</h3>
            <ul className="grid gap-2 text-sm">
              {items.slice(0, SHOWN).map((change) => (
                <li key={change.id} className="flex items-baseline justify-between gap-4">
                  <span className="line-clamp-2 min-w-0 break-words">{nameOf(change)}</span>
                  <span
                    className="shrink-0 text-muted-foreground"
                    title={`${change.actor}, ${formatDayTime(change.at)}`}
                  >
                    {actionLabels[change.action] ?? 'Changed'}
                  </span>
                </li>
              ))}
              {items.length > SHOWN && (
                <li className="text-muted-foreground">and {items.length - SHOWN} more</li>
              )}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

const stateLabels = { building: 'On its way', live: 'Live', late: 'Didn’t go live' };

function History({ history }: { history: PublishStatus['history'] }) {
  if (history.length === 0) return null;
  return (
    <section className="grid gap-3">
      <h2 className="font-semibold text-lg">Past publishes</h2>
      <ul className="divide-y rounded-2xl border bg-card">
        {history.map(({ id, actor, at, state }) => (
          <li key={id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="font-medium">{formatDayTime(at)}</p>
              <p className="break-all text-muted-foreground text-sm">{actor}</p>
            </div>
            <Badge variant={state === 'late' ? 'outline' : 'secondary'}>{stateLabels[state]}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}
