import {
  type Expense,
  type ExpensePayment,
  expensePaymentFormSchema,
  optionsOf,
  payerLabels,
  type ExpensePaymentForm as Values,
} from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { toIsoDay } from '@oo27/core/time';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { useMoneyMutations } from './queries.ts';

const people = [{ value: '', label: 'Choose who paid' }, ...optionsOf(payerLabels)];

const inBox = (kobo: number) => formatNumberInput(String(kobo / 100), 2);

function outcome(amount: string, owedKobo: number) {
  const left = owedKobo - Math.round((parseNumber(amount) ?? 0) * 100);
  if (left === 0) return 'This pays it in full';
  if (left > 0) return `${formatNaira(left)} will be left to pay`;
  return `This is ${formatNaira(-left)} more than the price`;
}

type Props = { expense: Expense; payment?: ExpensePayment; close: () => void };

export function PaymentForm({ expense, payment, close }: Props) {
  const { pay } = useMoneyMutations();
  const today = toIsoDay(new Date());
  const others = expense.paidKobo - (payment?.amountKobo ?? 0);
  const owedKobo = expense.totalKobo - others;
  const defaultValues: Values = {
    amount: payment ? inBox(payment.amountKobo) : owedKobo > 0 ? inBox(owedKobo) : '',
    paidOn: payment?.paidOn ?? today,
    paidBy: payment?.paidBy ?? ('' as Values['paidBy']),
    reference: payment?.reference ?? '',
  };
  const form = useAppForm({
    defaultValues,
    validators: { onChange: expensePaymentFormSchema },
    onSubmit: async ({ value }) => {
      await pay.mutateAsync({ expenseId: expense.id, id: payment?.id, form: value });
      close();
    },
  });

  return (
    <form.AppForm>
      <DrawerForm
        draft={payment ? `expense-payment:${payment.id}` : `expense-pay:${expense.id}`}
        title={payment ? 'Edit payment' : 'Record payment'}
        description={`${expense.name} · ${formatNaira(expense.totalKobo)}`}
        save={payment ? 'Save' : 'Record payment'}
        loadingText={payment ? undefined : 'Recording…'}
      >
        <form.AppField name="amount">
          {(field) => (
            <field.MoneyField
              label="Amount"
              required
              description={outcome(field.state.value, owedKobo)}
            />
          )}
        </form.AppField>
        <form.AppField name="paidBy">
          {(field) => <field.SelectField label="Who paid?" required options={people} />}
        </form.AppField>
        <form.AppField name="paidOn">
          {(field) => <field.DateField label="Date paid" required max={today} />}
        </form.AppField>
        <form.AppField name="reference">
          {(field) => (
            <field.TextField label="Reference" description="Such as the bank’s transfer number." />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
