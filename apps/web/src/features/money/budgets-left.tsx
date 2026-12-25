import { budgetsAfter } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import type { Money } from './queries.ts';

type Props = { money: Money; plan: Parameters<typeof budgetsAfter>[2] };

/** What a cost would leave in each budget it counts towards. */
export function BudgetsLeft({ money, plan }: Props) {
  return budgetsAfter(money.expenses, money.budgets, plan).map(({ scope, label, leftKobo }) => (
    <p key={scope} className="flex flex-wrap justify-between gap-x-4">
      {label}
      <span className={leftKobo < 0 ? 'font-semibold text-destructive' : undefined}>
        {leftKobo < 0
          ? `${formatNaira(-leftKobo)} over budget`
          : `${formatNaira(leftKobo)} left in the budget`}
      </span>
    </p>
  ));
}
