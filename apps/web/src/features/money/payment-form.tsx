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
import { WithTip } from './with-tip.tsx';

const people = [{ value: '', label: 'Choose who paid' }, ...optionsOf(payerLabels)];

const inBox = (kobo: number) => formatNumberInput(String(kobo / 100), 2);

function outcome(amount: string, owedKobo: number) {
  const left = owedKobo - Math.round((parseNumber(amount) ?? 0) * 100);
  if (left === 0) return 'This pays it in full. For a part payment, type a smaller amount.';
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
        description={[
          expense.name,
          formatNaira(expense.totalKobo),
          others > 0 && `${formatNaira(others)} ${payment ? 'in other payments' : 'paid so far'}`,
        ]
          .filter(Boolean)
          .join(' · ')}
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
        <WithTip
          about="Who paid?"
          tip="Whose money it was. The overview adds up what each person has paid."
        >
          <form.AppField name="paidBy">
            {(field) => <field.SelectField label="Who paid?" required options={people} />}
          </form.AppField>
        </WithTip>
        <form.AppField name="paidOn">
          {(field) => <field.DateField label="Date paid" required max={today} />}
        </form.AppField>
        <WithTip
          about="Reference"
          tip="Such as the bank’s transfer number, so you can find it again if the vendor asks."
        >
          <form.AppField name="reference">
            {(field) => <field.TextField label="Reference" />}
          </form.AppField>
        </WithTip>
      </DrawerForm>
    </form.AppForm>
  );
}
