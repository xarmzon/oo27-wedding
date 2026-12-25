import {
  owedKobo,
  paymentFormSchema,
  toKobo,
  type PaymentForm as Values,
} from '@oo27/core/aso-ebi';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { toIsoDay } from '@oo27/core/time';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { type Order, useOrderMutations } from './queries.ts';

function outcome(amount: string, owed: number) {
  const left = owed - toKobo(parseNumber(amount) ?? 0);
  if (left === owed) return `${formatNaira(owed)} left to pay`;
  if (left === 0) return 'This pays the order in full. For a part payment, type a smaller amount.';
  if (left > 0) return `${formatNaira(left)} will be left to pay`;
  return `This is ${formatNaira(-left)} more than they owe`;
}

export function PaymentForm({ order, close }: { order: Order; close: () => void }) {
  const { pay } = useOrderMutations();
  const owed = owedKobo(order);
  const today = toIsoDay(new Date());
  const defaultValues: Values = {
    amount: formatNumberInput(String(owed / 100), 2),
    reference: '',
    date: today,
  };
  const form = useAppForm({
    defaultValues,
    validators: { onChange: paymentFormSchema },
    onSubmit: async ({ value }) => {
      await pay.mutateAsync({ id: order.id, form: value });
      close();
    },
  });

  return (
    <form.AppForm>
      <DrawerForm
        draft={`payment:${order.id}`}
        title="Record payment"
        description={`${order.name} · ${order.qty} × ${order.packageName}`}
        save="Record payment"
        loadingText="Recording…"
      >
        <form.AppField name="amount">
          {(field) => (
            <field.MoneyField
              label="Amount"
              required
              description={outcome(field.state.value, owed)}
            />
          )}
        </form.AppField>
        <form.AppField name="reference">
          {(field) => <field.TextField label="Reference" />}
        </form.AppField>
        <form.AppField name="date">
          {(field) => <field.DateField label="Date paid" required max={today} />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
