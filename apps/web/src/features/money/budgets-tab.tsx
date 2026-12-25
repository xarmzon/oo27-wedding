import { type BudgetLine, budgetLines, budgetSums } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { BudgetMeter } from './budget-meter.tsx';
import { Panel } from './panel.tsx';
import type { Money } from './queries.ts';

const parts = {
  side: { name: 'Groom, bride and wedding', whole: 'the budget for the whole wedding' },
  category: { name: 'The categories', whole: 'the budget for Wedding' },
};

export function BudgetsTab({ money }: { money: Money }) {
  const lines = budgetLines(money.expenses, money.budgets);
  const of = (kind: BudgetLine['kind']) => lines.filter((line) => line.kind === kind);
  const categories = of('category').filter(
    ({ budgetKobo, plannedKobo }) => budgetKobo !== null || plannedKobo > 0,
  );
  const hasBudget = Object.keys(money.budgets).length > 0;
  const clashes = budgetSums(money.budgets).filter(({ leftKobo }) => (leftKobo ?? 0) < 0);

  return (
    <div className="grid gap-4">
      <p className="max-w-xl text-muted-foreground">
        {hasBudget
          ? 'Planned is everything on your list, paid or not.'
          : 'Say how much you want to spend, and see what is left as you plan. Set only the budgets you need.'}
      </p>
      {clashes.map(({ kind, partsKobo, leftKobo }) => (
        <p key={kind} className="rounded-2xl border bg-secondary px-4 py-3">
          {parts[kind].name} add up to <strong>{formatNaira(partsKobo)}</strong>. That is{' '}
          {formatNaira(-(leftKobo ?? 0))} more than {parts[kind].whole}.
        </p>
      ))}
      <Panel title="All together">
        <Lines lines={of('total')} />
      </Panel>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="By groom, bride and wedding">
          <Lines lines={of('side')} />
        </Panel>
        <Panel title="Wedding, by category" note="The ones with a budget or an expense">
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
