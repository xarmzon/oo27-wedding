import { type ExpenseCategory, type ExpenseSide, expenseSides } from '@oo27/core/enums';
import { type BudgetScope, budgetLines, categoryLabels, optionsOf } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { withFieldGroup } from '@oo27/ui/hooks/use-app-form';
import type { Money } from './queries.ts';
import { WithTip } from './with-tip.tsx';

const categories = [{ value: '', label: 'Choose a category' }, ...optionsOf(categoryLabels)];

/** Whose it is and its category, each with its budget. */
export const WhoseFields = withFieldGroup({
  defaultValues: {
    side: 'wedding' as ExpenseSide,
    category: '' as ExpenseCategory | '',
  },
  props: {} as { money: Money },
  render: function Fields({ group, money }) {
    const lines = budgetLines(money.expenses, money.budgets);
    const budgetNote = (scope: BudgetScope) => {
      const line = lines.find((line) => line.scope === scope);
      if (!line) return undefined;
      const { label, budgetKobo, plannedKobo } = line;
      return budgetKobo === null
        ? `No budget set for ${label} yet`
        : `Budget: ${formatNaira(budgetKobo)} · ${formatNaira(plannedKobo)} planned so far`;
    };
    return (
      <>
        <WithTip
          about="Whose is it?"
          tip="Groom or Bride for what is only for one of you. Wedding for what you share. A gift to each other goes under whoever buys it."
        >
          <group.AppField name="side">
            {(field) => (
              <field.ChipsField
                label="Whose is it?"
                required
                options={expenseSides}
                className="capitalize"
                description={budgetNote(`side_${field.state.value}`)}
              />
            )}
          </group.AppField>
        </WithTip>
        <group.Subscribe selector={({ values }) => values.side === 'wedding'}>
          {(isShared) =>
            isShared && (
              <WithTip
                about="Category"
                tip="The kind of cost. It decides which category budget this comes out of."
              >
                <group.AppField name="category">
                  {(field) => (
                    <field.SelectField
                      label="Category"
                      required
                      options={categories}
                      description={field.state.value && budgetNote(`category_${field.state.value}`)}
                    />
                  )}
                </group.AppField>
              </WithTip>
            )
          }
        </group.Subscribe>
      </>
    );
  },
});
