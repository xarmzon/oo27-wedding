import {
  type BudgetLine,
  budgetLines,
  byMonth,
  dueAround,
  dueNext,
  paidByPerson,
  totalsOf,
} from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatDay } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import { Meter } from '@oo27/ui/components/meter';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { Link } from '@tanstack/react-router';
import { lazy, type ReactNode, Suspense } from 'react';
import { BudgetMeter } from './budget-meter.tsx';
import { dueText, ExpenseBadge } from './expense-status.tsx';
import type { OpenDialog } from './money-dialogs.tsx';
import { NothingYet } from './nothing-yet.tsx';
import { Panel } from './panel.tsx';
import type { Money } from './queries.ts';

// The chart library is large, so the numbers don't wait for it.
const MonthsChart = lazy(() =>
  import('./months-chart.tsx').then((m) => ({ default: m.MonthsChart })),
);

const NEXT_SHOWN = 5;
const wide = 'grid gap-x-8 gap-y-5 lg:grid-cols-2';

export function OverviewTab({ money, open }: { money: Money; open: OpenDialog }) {
  const { expenses, budgets, asoPaidKobo, weddingDay } = money;
  const totals = totalsOf(expenses);
  const lines = budgetLines(expenses, budgets);
  const [whole] = lines;
  const next = dueNext(expenses);
  const people = paidByPerson(expenses);
  const months = byMonth(expenses);
  const spending = (kind: BudgetLine['kind']) =>
    lines.filter((line) => line.kind === kind && line.plannedKobo > 0);

  return (
    <div className="grid gap-4">
      <dl className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
        <Figure label="Planned">{formatNaira(totals.plannedKobo)}</Figure>
        <Figure label="Paid">{formatNaira(totals.paidKobo)}</Figure>
        <Figure label="Still to pay">{formatNaira(totals.owedKobo)}</Figure>
        <Figure label="Came in from aso-ebi" note="Not taken off what you spend">
          {formatNaira(asoPaidKobo)}
        </Figure>
      </dl>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid gap-4">
          <Panel title="Budget">
            {whole?.budgetKobo != null ? (
              <BudgetMeter line={whole} />
            ) : (
              <div className="grid justify-items-start gap-3">
                <p className="text-muted-foreground">
                  There is no budget for the whole wedding yet.
                </p>
                <Button variant="outline" onClick={() => open({ type: 'budgets' })}>
                  Set budgets
                </Button>
              </div>
            )}
            <OverBudget lines={lines} />
          </Panel>
          {expenses.length > 0 && (
            <Panel title="Groom, bride and wedding" note="What each one costs, and what is paid">
              <Spending lines={spending('side')} />
            </Panel>
          )}
        </div>
        {expenses.length === 0 ? (
          <NothingYet open={open} />
        ) : (
          <Panel title="Due next">
            {next.length === 0 ? (
              <p className="text-muted-foreground">Nothing with a date is waiting to be paid.</p>
            ) : (
              <ul className="grid gap-3">
                {next.slice(0, NEXT_SHOWN).map((expense) => (
                  <li key={expense.id} className="flex items-center gap-3">
                    <div className="grid min-w-0 flex-1 gap-0.5">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                        {expense.name}
                        <ExpenseBadge expense={expense} />
                      </p>
                      <p className="text-muted-foreground text-sm">
                        {formatNaira(expense.owedKobo)} · {dueText(expense.dueOn ?? '')}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      aria-label={`Pay ${expense.name}`}
                      onClick={() => open({ type: 'pay', expense })}
                    >
                      Pay
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {next.length > NEXT_SHOWN && (
              <Button
                variant="link"
                className="justify-self-start px-0"
                render={
                  <Link
                    to="/admin/money"
                    search={{ tab: 'expenses', show: 'to-pay', sort: 'due' }}
                    aria-label="See everything to pay"
                  />
                }
              >
                See everything to pay
              </Button>
            )}
          </Panel>
        )}
        {months.length > 0 && (
          <Panel title="Month by month" className="lg:col-span-2">
            <Suspense fallback={<Skeleton className="h-64" />}>
              <MonthsChart months={months} />
            </Suspense>
            <WhenDue money={money} weddingDay={weddingDay} />
          </Panel>
        )}
        {expenses.length > 0 && (
          <>
            <Panel title="Wedding, by category" className="lg:col-span-2">
              <Spending lines={spending('category')} isWide />
            </Panel>
            <Panel title="Who paid" className="lg:col-span-2">
              {people.length === 0 ? (
                <p className="text-muted-foreground">Nothing has been paid yet.</p>
              ) : (
                <ul className={wide}>
                  {people.map(({ payer, label, paidKobo }) => (
                    <li key={payer}>
                      <Meter
                        label={label}
                        text={formatNaira(paidKobo)}
                        value={paidKobo}
                        max={totals.paidKobo}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </div>
    </div>
  );
}

function OverBudget({ lines }: { lines: BudgetLine[] }) {
  const over = lines.filter(({ kind, state }) => kind !== 'total' && state === 'over');
  if (over.length === 0) return null;
  return (
    <ul className="grid gap-1 text-sm">
      {over.map(({ scope, label, leftKobo }) => (
        <li key={scope}>
          <strong>{label}</strong> is {formatNaira(-(leftKobo ?? 0))} over its budget.
        </li>
      ))}
    </ul>
  );
}

function WhenDue({ money, weddingDay }: { money: Money; weddingDay: string | null }) {
  const { beforeKobo, afterKobo, undatedKobo } = dueAround(money.expenses, weddingDay);
  const before = weddingDay ? `by the wedding on ${formatDay(weddingDay)}` : 'on a set date';
  return (
    <p className="text-muted-foreground text-sm">
      {beforeKobo > 0 ? (
        <>
          <strong className="text-foreground">{formatNaira(beforeKobo)}</strong> is still due{' '}
          {before}.
        </>
      ) : (
        `Nothing is still due ${before}.`
      )}
      {afterKobo > 0 && ` ${formatNaira(afterKobo)} is due after it.`}
      {undatedKobo > 0 && ` ${formatNaira(undatedKobo)} has no date yet, so it isn’t in the chart.`}
    </p>
  );
}

function Spending({ lines, isWide }: { lines: BudgetLine[]; isWide?: boolean }) {
  return (
    <ul className={isWide ? wide : 'grid gap-5'}>
      {lines
        .toSorted((a, b) => b.plannedKobo - a.plannedKobo)
        .map(({ scope, label, plannedKobo, paidKobo }) => (
          <li key={scope}>
            <Meter
              label={label}
              text={`${formatNaira(paidKobo)} paid of ${formatNaira(plannedKobo)}`}
              value={paidKobo}
              max={plannedKobo}
            />
          </li>
        ))}
    </ul>
  );
}

function Figure({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-3 md:p-4">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="font-bold text-lg tabular-nums md:text-2xl">{children}</dd>
      {note && <dd className="text-muted-foreground text-xs">{note}</dd>}
    </div>
  );
}
