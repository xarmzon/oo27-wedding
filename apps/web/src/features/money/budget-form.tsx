import {
  type BudgetScope,
  type Budgets,
  budgetClashes,
  budgetFormSchema,
  budgetLines,
  type BudgetForm as Values,
} from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { type Money, useMoneyMutations } from './queries.ts';

const groups = [
  { kind: 'side', title: 'Groom, bride and wedding' },
  { kind: 'category', title: 'Categories' },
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
  const form = useAppForm({
    defaultValues: Object.fromEntries(
      lines.map(({ scope, budgetKobo }) => [
        scope,
        budgetKobo === null ? '' : formatNumberInput(String(budgetKobo / 100), 2),
      ]),
    ) as Values,
    validators: { onChange: budgetFormSchema },
    onSubmit: async ({ value }) => {
      await saveBudgets.mutateAsync(value);
      close();
    },
  });
  const field = (scope: BudgetScope, label: string, plannedKobo: number) => (
    <form.AppField key={scope} name={scope}>
      {(box) => (
        <box.MoneyField
          label={label}
          description={plannedKobo > 0 ? `${formatNaira(plannedKobo)} planned` : undefined}
        />
      )}
    </form.AppField>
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
        {groups.map(({ kind, title }) => (
          <fieldset key={kind} className="grid gap-5 border-t pt-5">
            <legend className="sr-only">{title}</legend>
            <p aria-hidden className="font-semibold">
              {title}
            </p>
            <form.Subscribe
              selector={({ values }) =>
                budgetClashes(typed(values)).find((clash) => clash.kind === kind)?.overKobo
              }
            >
              {(overKobo) =>
                overKobo !== undefined && (
                  <p role="status" className="rounded-xl bg-secondary px-3.5 py-3 text-sm">
                    These add up to {formatNaira(overKobo)} more than the whole wedding.
                  </p>
                )
              }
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
