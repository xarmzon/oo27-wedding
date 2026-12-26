import type { Task } from '@oo27/core/board';
import { estimatesOf, moneyByStatus } from '@oo27/core/board-money';
import { byMonth } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { buttonVariants } from '@oo27/ui/components/button';
import { Meter } from '@oo27/ui/components/meter';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { Link } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { Panel } from '../money/panel.tsx';
import type { Money } from '../money/queries.ts';

const MonthsChart = lazy(() =>
  import('../money/months-chart.tsx').then((m) => ({ default: m.MonthsChart })),
);

const differenceText = (moreKobo: number) =>
  moreKobo === 0
    ? 'As estimated'
    : `${formatNaira(Math.abs(moreKobo))} ${moreKobo > 0 ? 'over' : 'under'}`;

export function AnalysisTab({ tasks, money }: { tasks: Task[]; money: Money }) {
  const { expenses } = money;
  if (expenses.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
        <p className="max-w-md text-balance text-muted-foreground">
          Nothing to add up yet. Open a card and add what it costs, or start from the Money page.
        </p>
        <Link to="/admin/money" className={buttonVariants()}>
          Go to Money
        </Link>
      </div>
    );
  }
  const columns = moneyByStatus(tasks, expenses);
  const blocked = columns.find(({ status }) => status === 'blocked');
  const months = byMonth(expenses);
  const { rows, estimateKobo, totalKobo, moreKobo } = estimatesOf(expenses);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel title="Money in each column" note="What is paid, of what is planned">
        {blocked && blocked.owedKobo > 0 && (
          <p className="rounded-xl bg-secondary px-3.5 py-3 text-sm">
            <strong>{formatNaira(blocked.owedKobo)}</strong> still to pay waits in Blocked.
          </p>
        )}
        <ul className="grid gap-5">
          {columns
            .filter(({ count }) => count > 0)
            .map(({ status, label, paidKobo, plannedKobo }) => (
              <li key={status ?? 'none'}>
                <Meter
                  label={label}
                  text={`${formatNaira(paidKobo)} of ${formatNaira(plannedKobo)}`}
                  value={paidKobo}
                  max={plannedKobo}
                />
              </li>
            ))}
        </ul>
      </Panel>
      <Panel title="Estimates and real prices" note="For expenses that came from a calculation">
        {rows.length === 0 ? (
          <p className="text-muted-foreground">
            None yet. Add a calculation to your expenses to see how close it was.
          </p>
        ) : (
          <>
            <p>
              Estimated {formatNaira(estimateKobo)}, now {formatNaira(totalKobo)}:{' '}
              <strong>{differenceText(moreKobo)}</strong>
            </p>
            <ul className="grid divide-y text-sm">
              {rows.map((row) => (
                <li key={row.id} className="flex items-start justify-between gap-4 py-2">
                  <div className="min-w-0">
                    <p className="break-words font-medium">{row.name}</p>
                    <p className="text-muted-foreground">
                      {formatNaira(row.estimateKobo)} estimated, {formatNaira(row.totalKobo)} now
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {differenceText(row.moreKobo)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>
      {months.length > 0 && (
        <Panel
          title="Month by month"
          note="What was paid, and what falls due"
          className="lg:col-span-2"
        >
          <Suspense fallback={<Skeleton className="h-64" />}>
            <MonthsChart months={months} />
          </Suspense>
        </Panel>
      )}
    </div>
  );
}
