import { type Expense, type ExpenseStatus, expenseStatus } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { daysUntil, formatDay, toIsoDay } from '@oo27/core/time';
import { Badge } from '@oo27/ui/components/badge';

const statuses: Record<
  ExpenseStatus,
  { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
  unpaid: { label: 'Not paid', variant: 'outline' },
  part: { label: 'Part paid', variant: 'secondary' },
  overdue: { label: 'Overdue', variant: 'destructive' },
  paid: { label: 'Paid', variant: 'default' },
};

export function ExpenseBadge({ expense }: { expense: Expense }) {
  const { label, variant } = statuses[expenseStatus(expense, toIsoDay(new Date()))];
  return <Badge variant={variant}>{label}</Badge>;
}

export function Paid({ expense: { paidKobo, owedKobo, totalKobo } }: { expense: Expense }) {
  const over = paidKobo - totalKobo;
  return (
    <>
      {formatNaira(paidKobo)} paid
      {(owedKobo > 0 || over > 0) && (
        <span className="block font-normal text-muted-foreground text-xs">
          {over > 0 ? `${formatNaira(over)} over the price` : `${formatNaira(owedKobo)} left`}
        </span>
      )}
    </>
  );
}

/** The price against what a calculation said, for an expense that came from one. */
export function Estimate({ expense: { totalKobo, estimateKobo } }: { expense: Expense }) {
  if (estimateKobo === null) return null;
  const more = totalKobo - estimateKobo;
  return (
    <span className="block font-normal text-muted-foreground text-xs">
      {more === 0
        ? 'As estimated'
        : `${formatNaira(Math.abs(more))} ${more > 0 ? 'over' : 'under'} the estimate of ${formatNaira(estimateKobo)}`}
    </span>
  );
}

/** `1 Jan 2027, in 7 days` */
export function dueText(dueOn: string) {
  const days = daysUntil(dueOn);
  const when =
    days === 0
      ? 'today'
      : days === 1
        ? 'tomorrow'
        : days > 1
          ? `in ${days} days`
          : `${-days} ${days === -1 ? 'day' : 'days'} ago`;
  return `${formatDay(dueOn)}, ${when}`;
}
