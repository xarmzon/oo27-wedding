import {
  type BudgetScope,
  type Budgets,
  budgetFormSchema,
  budgetLines,
  budgetSums,
  type BudgetForm as Values,
} from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { useState } from 'react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { budgetHints } from './budget-hints.ts';
import { type Money, useMoneyMutations } from './queries.ts';
import { WithTip } from './with-tip.tsx';

const groups = [
  { kind: 'side', title: 'Groom, bride and wedding', whole: 'the whole wedding' },
  { kind: 'category', title: 'Wedding, by category', whole: 'the Wedding budget' },
] as const;

const typed = (values: Values) =>
  Object.fromEntries(
    Object.entries(values).flatMap(([scope, text]) => {
      const amount = parseNumber(text);
      return amount === null ? [] : [[scope, Math.round(amount * 100)]];
    }),
  ) as Budgets;

export function BudgetForm({ money, close }: { money: Money; close: () => void }) {
  const { saveBudgets } = useMoneyMutations();
  const lines = budgetLines(money.expenses, money.budgets);
  const [opened] = useState(
    () =>
      Object.fromEntries(
        lines.map(({ scope, budgetKobo }) => [
          scope,
          budgetKobo === null ? '' : formatNumberInput(String(budgetKobo / 100), 2),
        ]),
      ) as Values,
  );
  const form = useAppForm({
    defaultValues: opened,
    validators: { onChange: budgetFormSchema },
    onSubmit: async ({ value }) => {
      // Only what changed, so two people can set different budgets at the same time.
      const changed = Object.entries(value).filter(
        ([scope, text]) => text !== opened[scope as BudgetScope],
      );
      await saveBudgets.mutateAsync(Object.fromEntries(changed));
      close();
    },
  });
  const field = (scope: BudgetScope, label: string, plannedKobo: number) => (
    <WithTip key={scope} about={label} tip={budgetHints[scope]}>
      <form.AppField name={scope}>
        {(box) => (
          <box.MoneyField
            label={label}
            description={plannedKobo > 0 ? `${formatNaira(plannedKobo)} planned` : undefined}
          />
        )}
      </form.AppField>
    </WithTip>
  );

  return (
    <form.AppForm>
      <DrawerForm
        draft="budgets"
        title="Budgets"
        description="Leave a box empty for no budget."
        save="Save budgets"
      >
        {lines
          .filter(({ kind }) => kind === 'total')
          .map(({ scope, label, plannedKobo }) => field(scope, label, plannedKobo))}
        {groups.map(({ kind, title, whole }) => (
          <fieldset key={kind} className="grid gap-5 border-t">
            <legend className="sr-only">{title}</legend>
            <form.Subscribe selector={({ values }) => values}>
              {(values) => <Sum title={title} whole={whole} kind={kind} budgets={typed(values)} />}
            </form.Subscribe>
            {lines
              .filter((line) => line.kind === kind)
              .map(({ scope, label, plannedKobo }) => field(scope, label, plannedKobo))}
          </fieldset>
        ))}
      </DrawerForm>
    </form.AppForm>
  );
}

type SumProps = {
  title: string;
  whole: string;
  kind: (typeof groups)[number]['kind'];
  budgets: Budgets;
};

/** Stays in view while its boxes scroll by. */
function Sum({ title, whole, kind, budgets }: SumProps) {
  const { partsKobo = 0, leftKobo = null } =
    budgetSums(budgets).find((sum) => sum.kind === kind) ?? {};
  // A number that is too long to be right is refused when it is saved.
  if (!Number.isSafeInteger(partsKobo)) return null;
  return (
    <div
      role="status"
      className="sticky -top-4 z-10 -mx-4 grid gap-0.5 border-b bg-popover px-4 py-3 text-sm"
    >
      <p className="flex justify-between gap-4 font-semibold text-base">
        {title}
        <span className="tabular-nums">{formatNaira(partsKobo)}</span>
      </p>
      {leftKobo !== null && (
        <p className={leftKobo < 0 ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
          {leftKobo < 0
            ? `${formatNaira(-leftKobo)} more than ${whole}`
            : leftKobo === 0
              ? `Exactly ${whole}`
              : `${formatNaira(leftKobo)} of ${whole} still to share out`}
        </p>
      )}
    </div>
  );
}
