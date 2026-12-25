import type { BudgetLine, BudgetState } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { Meter } from '@oo27/ui/components/meter';
import {
  CircleCheckIcon,
  type LucideIcon,
  OctagonAlertIcon,
  TriangleAlertIcon,
} from 'lucide-react';

const looks: Record<BudgetState, { bar: string; text: string; icon: LucideIcon }> = {
  fine: { bar: 'bg-primary', text: '', icon: CircleCheckIcon },
  close: { bar: 'bg-amber-600', text: 'text-amber-800', icon: TriangleAlertIcon },
  over: { bar: 'bg-destructive', text: 'text-destructive', icon: OctagonAlertIcon },
};

export function BudgetMeter({ line }: { line: BudgetLine }) {
  const { label, budgetKobo, plannedKobo, paidKobo, leftKobo, state } = line;
  if (budgetKobo === null || leftKobo === null || state === null) {
    return (
      <div className="grid gap-1 text-sm">
        <p className="font-medium">{label}</p>
        <p className="text-muted-foreground">
          {formatNaira(plannedKobo)} planned · {formatNaira(paidKobo)} paid · no budget yet
        </p>
      </div>
    );
  }
  const { bar, text, icon: Icon } = looks[state];
  return (
    <div className="grid gap-2 text-sm">
      <Meter
        label={label}
        text={`${formatNaira(plannedKobo)} planned of ${formatNaira(budgetKobo)}`}
        value={Math.min(plannedKobo, budgetKobo)}
        // A budget of ₦0 is full as soon as anything is planned.
        max={budgetKobo || 1}
        barClassName={bar}
      />
      <p className="flex flex-wrap justify-between gap-x-4">
        <span className={`flex items-center gap-1.5 font-semibold ${text}`}>
          <Icon aria-hidden className="size-4" />
          {leftKobo < 0
            ? `${formatNaira(-leftKobo)} over budget`
            : `${formatNaira(leftKobo)} left${state === 'close' ? ', nearly used up' : ''}`}
        </span>
        <span className="text-muted-foreground">{formatNaira(paidKobo)} paid</span>
      </p>
    </div>
  );
}
