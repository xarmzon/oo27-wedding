import { owedKobo, paymentFormSchema, type PaymentForm as Values } from '@oo27/core/aso-ebi';
import { formatNaira } from '@oo27/core/money';
import { toIsoDay } from '@oo27/core/time';
import { Input } from '@oo27/ui/components/input';
import { useForm } from '@tanstack/react-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { FormField } from '../admin/form-field.tsx';
import { NumberInput } from '../admin/number-input.tsx';
import { type Order, useOrderMutations } from './queries.ts';

function outcome(amount: number, owed: number) {
  const left = owed - Math.round(amount * 100);
  if (!(amount > 0)) return `${formatNaira(owed)} left to pay`;
  if (left === 0) return 'This pays the order in full';
  if (left > 0) return `${formatNaira(left)} will be left to pay`;
  return `This is ${formatNaira(-left)} more than they owe`;
}

export function PaymentForm({ order, close }: { order: Order; close: () => void }) {
  const { pay } = useOrderMutations();
  const owed = owedKobo(order);
  const today = toIsoDay(new Date());
  const defaultValues: Values = { amount: owed / 100, reference: '', date: today };
  const form = useForm({
    defaultValues,
    validators: { onSubmit: paymentFormSchema },
    onSubmit: async ({ value }) => {
      await pay.mutateAsync({ id: order.id, form: value }).then(close, () => {});
    },
  });

  return (
    <DrawerForm
      title="Record payment"
      description={`${order.name} · ${order.qty} × ${order.packageName}`}
      save="Record payment"
      isSaving={pay.isPending}
      onSubmit={form.handleSubmit}
      close={close}
    >
      <form.Field name="amount">
        {(field) => (
          <FormField field={field} label="Amount (₦)" hint={outcome(field.state.value, owed)}>
            {(control) => (
              <NumberInput
                {...control}
                min={0}
                step="any"
                value={field.state.value}
                onChange={field.handleChange}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="reference">
        {(field) => (
          <FormField field={field} label="Reference (optional)">
            {(control) => (
              <Input
                {...control}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="date">
        {(field) => (
          <FormField field={field} label="Date paid">
            {(control) => (
              <Input
                {...control}
                type="date"
                max={today}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
    </DrawerForm>
  );
}
