import { type BudgetLine, budgetClashes, budgetLines } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { Button } from '@oo27/ui/components/button';
import { PencilIcon } from 'lucide-react';
import { BudgetMeter } from './budget-meter.tsx';
import type { OpenDialog } from './money-dialogs.tsx';
import { Panel } from './panel.tsx';
import type { Money } from './queries.ts';

const parts = { side: 'Groom, bride and wedding', category: 'The categories' };

export function BudgetsTab({ money, open }: { money: Money; open: OpenDialog }) {
  const lines = budgetLines(money.expenses, money.budgets);
  const of = (kind: BudgetLine['kind']) => lines.filter((line) => line.kind === kind);
  const categories = of('category').filter(
    ({ budgetKobo, plannedKobo }) => budgetKobo !== null || plannedKobo > 0,
  );
  const hasBudget = lines.some(({ budgetKobo }) => budgetKobo !== null);
  const clashes = budgetClashes(money.budgets);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-muted-foreground">
          {hasBudget
            ? 'Planned is everything on your list, paid or not.'
            : 'Say how much you want to spend, and see what is left as you plan. Set only the budgets you need.'}
        </p>
        <Button
          variant="outline"
          className="w-full md:w-auto"
          onClick={() => open({ type: 'budgets' })}
        >
          <PencilIcon />
          {hasBudget ? 'Edit budgets' : 'Set budgets'}
        </Button>
      </div>
      {clashes.map(({ kind, partsKobo, overKobo }) => (
        <p key={kind} className="rounded-2xl border bg-secondary px-4 py-3">
          {parts[kind]} add up to <strong>{formatNaira(partsKobo)}</strong>. That is{' '}
          {formatNaira(overKobo)} more than the budget for the whole wedding.
        </p>
      ))}
      <Panel title="All together">
        <Lines lines={of('total')} />
      </Panel>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="By groom, bride and wedding">
          <Lines lines={of('side')} />
        </Panel>
        <Panel title="By category" note="The ones with a budget or an expense">
          {categories.length > 0 ? (
            <Lines lines={categories} />
          ) : (
            <p className="text-muted-foreground">Nothing yet.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}

const Lines = ({ lines }: { lines: BudgetLine[] }) => (
  <ul className="grid gap-6">
    {lines.map((line) => (
      <li key={line.scope}>
        <BudgetMeter line={line} />
      </li>
    ))}
  </ul>
);
