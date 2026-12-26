import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { lazy, type ReactNode, Suspense } from 'react';
import { StorageMeter } from '../photos/storage-meter.tsx';
import { Due } from './due.tsx';
import { Figures } from './figures.tsx';
import { Latest } from './latest.tsx';
import { dashboardOptions } from './queries.ts';
import { QuickActions } from './quick-actions.tsx';
import { Vault } from './vault.tsx';

// The chart library is large, so the numbers don't wait for it.
const SignupsChart = lazy(() => import('./charts.tsx').then((m) => ({ default: m.SignupsChart })));
const CitiesChart = lazy(() => import('./charts.tsx').then((m) => ({ default: m.CitiesChart })));
const AsoChart = lazy(() => import('./charts.tsx').then((m) => ({ default: m.AsoChart })));

export function DashboardPage() {
  const { data } = useQuery(dashboardOptions());
  return (
    <div className="grid gap-6">
      <QuickActions />
      {data ? (
        <>
          <Figures data={data} />
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              title="On your board"
              note="Overdue, or due in the next 7 days"
              className="lg:col-span-2"
            >
              <Due tasks={data.due} />
            </Panel>
            <Panel title="Sign-ups a day" note="The last 60 days" className="lg:col-span-2">
              <SignupsChart days={data.perDay} />
            </Panel>
            <Panel title="Where people are coming from" note="People, without those who declined">
              <CitiesChart cities={data.cities} />
            </Panel>
            <Panel title="Aso-ebi by package" note="Units, without cancelled orders">
              <AsoChart packages={data.aso.packages} />
            </Panel>
            <Panel title="Memory vault" className="lg:col-span-2">
              <Vault memories={data.vault} />
            </Panel>
            <Panel title="Latest from guests" className="lg:col-span-2">
              <Latest entries={data.latest} />
            </Panel>
            <Panel
              title="Photo storage"
              note="Uploads stop when a space is full"
              className="lg:col-span-2"
            >
              <div className="grid gap-5 md:grid-cols-2">
                <StorageMeter label="Your photos" />
                <StorageMeter share="guest" label="Guests’ photos" />
              </div>
            </Panel>
          </div>
        </>
      ) : (
        <Skeleton className="h-[40rem] rounded-2xl" />
      )}
    </div>
  );
}

type PanelProps = { title: string; note?: string; className?: string; children: ReactNode };

function Panel({ title, note, className, children }: PanelProps) {
  return (
    <section
      className={`grid min-w-0 content-start gap-4 rounded-2xl border bg-card p-4 md:p-6 ${className ?? ''}`}
    >
      <div>
        <h2 className="font-semibold text-lg">{title}</h2>
        {note && <p className="text-muted-foreground text-sm">{note}</p>}
      </div>
      <Suspense fallback={<Skeleton className="h-52" />}>{children}</Suspense>
    </section>
  );
}
