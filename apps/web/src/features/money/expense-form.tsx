import type { Task } from '@oo27/core/board';
import {
  type Expense,
  expenseFormSchema,
  expenseTotalKobo,
  type ExpenseForm as Values,
} from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { formatPhone } from '@oo27/core/phone';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { useState } from 'react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { BudgetsLeft } from './budgets-left.tsx';
import { Estimate } from './expense-status.tsx';
import { type Money, useMoneyMutations } from './queries.ts';
import { WhoseFields } from './whose-fields.tsx';
import { WithTip } from './with-tip.tsx';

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

type Props = {
  expense?: Expense;
  /** The card a new expense is added from. */
  task?: Task;
  money: Money;
  close: () => void;
};

export function ExpenseForm({ expense, task, money, close }: Props) {
  const { save } = useMoneyMutations();
  const [opened] = useState(() => {
    if (expense) return toForm(expense);
    return task ? { ...empty, name: task.title, side: task.side, dueOn: task.dueOn ?? '' } : empty;
  });
  const form = useAppForm({
    defaultValues: opened,
    validators: { onChange: expenseFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ id: expense?.id, taskId: task?.id, form: value });
      close();
    },
  });

  return (
    <form.AppForm>
      <DrawerForm
        draft={task ? `expense-on:${task.id}` : `expense:${expense?.id ?? 'new'}`}
        title={expense ? 'Edit expense' : 'Add expense'}
        description={task && `It goes on the card “${task.title}”.`}
      >
        <form.AppField name="name">
          {(field) => <field.TextField label="What is it?" required />}
        </form.AppField>
        <WhoseFields form={form} fields={{ side: 'side', category: 'category' }} money={money} />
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

function Outcome({ values, expense, money }: Omit<Props, 'close' | 'task'> & { values: Values }) {
  const totalKobo = expenseTotalKobo(parseNumber(values.qty), parseNumber(values.unitPrice));
  if (totalKobo === 0 || !Number.isSafeInteger(totalKobo)) return null;
  return (
    <div role="status" className="grid gap-1 rounded-xl bg-secondary px-3.5 py-3 text-sm">
      <p className="flex justify-between gap-4 font-semibold text-base">
        Total <span className="tabular-nums">{formatNaira(totalKobo)}</span>
      </p>
      {expense && <Estimate expense={{ ...expense, totalKobo }} />}
      <BudgetsLeft
        money={money}
        plan={{
          id: expense?.id,
          side: values.side,
          category: (values.side === 'wedding' && values.category) || null,
          totalKobo,
        }}
      />
    </div>
  );
}
