import { expenseSides } from '@oo27/core/enums';
import {
  type BudgetScope,
  budgetLines,
  budgetsAfter,
  categoryLabels,
  type Expense,
  expenseFormSchema,
  expenseTotalKobo,
  optionsOf,
  type ExpenseForm as Values,
} from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { formatPhone } from '@oo27/core/phone';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { type Money, useMoneyMutations } from './queries.ts';
import { WithTip } from './with-tip.tsx';

const categories = [{ value: '', label: 'Choose a category' }, ...optionsOf(categoryLabels)];

const empty = {
  name: '',
  side: 'wedding' as Values['side'],
  category: '' as Values['category'],
  qty: '1',
  unitPrice: '',
  dueOn: '',
  vendor: '',
  vendorPhone: '',
  bought: false,
  note: '',
};

const toForm = (expense: Expense): Values => ({
  name: expense.name,
  side: expense.side,
  category: expense.category ?? '',
  qty: formatNumberInput(String(expense.qty)),
  unitPrice: formatNumberInput(String(expense.unitPriceKobo / 100), 2),
  dueOn: expense.dueOn ?? '',
  vendor: expense.vendor ?? '',
  vendorPhone: expense.phoneE164 ? formatPhone(expense.phoneE164) : '',
  bought: expense.bought,
  note: expense.note ?? '',
});

type Props = { expense?: Expense; money: Money; close: () => void };

export function ExpenseForm({ expense, money, close }: Props) {
  const { save } = useMoneyMutations();
  const lines = budgetLines(money.expenses, money.budgets);
  const budgetNote = (scope: BudgetScope) => {
    const line = lines.find((line) => line.scope === scope);
    if (!line) return undefined;
    const { label, budgetKobo, plannedKobo } = line;
    return budgetKobo === null
      ? `No budget set for ${label} yet`
      : `Budget: ${formatNaira(budgetKobo)} · ${formatNaira(plannedKobo)} planned so far`;
  };
  const form = useAppForm({
    defaultValues: expense ? toForm(expense) : empty,
    validators: { onChange: expenseFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ id: expense?.id, form: value });
      close();
    },
  });

  return (
    <form.AppForm>
      <DrawerForm
        draft={`expense:${expense?.id ?? 'new'}`}
        title={expense ? 'Edit expense' : 'Add expense'}
      >
        <form.AppField name="name">
          {(field) => <field.TextField label="What is it?" required />}
        </form.AppField>
        <WithTip
          about="Whose is it?"
          tip="Groom or Bride for what is only for one of you. Wedding for what you share."
        >
          <form.AppField name="side">
            {(field) => (
              <field.ChipsField
                label="Whose is it?"
                required
                options={expenseSides}
                className="capitalize"
                description={budgetNote(`side_${field.state.value}`)}
              />
            )}
          </form.AppField>
        </WithTip>
        <form.Subscribe selector={({ values }) => values.side === 'wedding'}>
          {(isShared) =>
            isShared && (
              <WithTip
                about="Category"
                tip="The kind of cost. It decides which category budget this comes out of."
              >
                <form.AppField name="category">
                  {(field) => (
                    <field.SelectField
                      label="Category"
                      required
                      options={categories}
                      description={field.state.value && budgetNote(`category_${field.state.value}`)}
                    />
                  )}
                </form.AppField>
              </WithTip>
            )
          }
        </form.Subscribe>
        <div className="grid grid-cols-[2fr_3fr] items-start gap-3">
          <form.AppField name="qty">
            {(field) => <field.NumberField label="Quantity" required />}
          </form.AppField>
          <form.AppField name="unitPrice">
            {(field) => <field.MoneyField label="Price each" required />}
          </form.AppField>
        </div>
        <form.Subscribe selector={({ values }) => values}>
          {(values) => <Outcome values={values} expense={expense} money={money} />}
        </form.Subscribe>
        <WithTip
          about="Pay by"
          tip="The last day to pay the rest. It shows under “Due next”, and as overdue after that day."
        >
          <form.AppField name="dueOn">
            {(field) => <field.DateField label="Pay by" />}
          </form.AppField>
        </WithTip>
        <form.AppField name="vendor">{(field) => <field.TextField label="Vendor" />}</form.AppField>
        <WithTip
          about="Vendor’s phone"
          tip="Lets you open a WhatsApp chat with them from the list."
        >
          <form.AppField name="vendorPhone">
            {(field) => <field.TextField label="Vendor’s phone" type="tel" />}
          </form.AppField>
        </WithTip>
        <WithTip
          about="Already bought or booked"
          tip="For what you already have or have booked. It has nothing to do with whether it is paid."
          isInline
        >
          <form.AppField name="bought">
            {(field) => <field.SwitchField label="Already bought or booked" />}
          </form.AppField>
        </WithTip>
        <form.AppField name="note">{(field) => <field.TextareaField label="Note" />}</form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

function Outcome({ values, expense, money }: Omit<Props, 'close'> & { values: Values }) {
  const totalKobo = expenseTotalKobo(parseNumber(values.qty), parseNumber(values.unitPrice));
  if (totalKobo === 0 || !Number.isSafeInteger(totalKobo)) return null;
  const left = budgetsAfter(money.expenses, money.budgets, {
    id: expense?.id,
    side: values.side,
    category: (values.side === 'wedding' && values.category) || null,
    totalKobo,
  });
  return (
    <div role="status" className="grid gap-1 rounded-xl bg-secondary px-3.5 py-3 text-sm">
      <p className="flex justify-between gap-4 font-semibold text-base">
        Total <span className="tabular-nums">{formatNaira(totalKobo)}</span>
      </p>
      {left.map(({ scope, label, leftKobo }) => (
        <p key={scope} className="flex flex-wrap justify-between gap-x-4">
          {label}
          <span className={leftKobo < 0 ? 'font-semibold text-destructive' : undefined}>
            {leftKobo < 0
              ? `${formatNaira(-leftKobo)} over budget`
              : `${formatNaira(leftKobo)} left in the budget`}
          </span>
        </p>
      ))}
    </div>
  );
}
