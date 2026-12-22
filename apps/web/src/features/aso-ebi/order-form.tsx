import { orderFormSchema, type OrderForm as Values } from '@oo27/core/aso-ebi';
import { formatNaira } from '@oo27/core/money';
import { formatPhone } from '@oo27/core/phone';
import { Input } from '@oo27/ui/components/input';
import { Textarea } from '@oo27/ui/components/textarea';
import { useForm } from '@tanstack/react-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { FormField } from '../admin/form-field.tsx';
import { NumberInput } from '../admin/number-input.tsx';
import { type Order, useOrderMutations } from './queries.ts';

export function OrderForm({ order, close }: { order: Order; close: () => void }) {
  const { update } = useOrderMutations();
  const defaultValues: Values = {
    name: order.name,
    phone: formatPhone(order.phoneE164),
    qty: order.qty,
    amountPaid: order.amountPaidKobo / 100,
    adminNote: order.adminNote ?? '',
  };
  const form = useForm({
    defaultValues,
    validators: { onSubmit: orderFormSchema },
    onSubmit: async ({ value }) => {
      await update.mutateAsync({ id: order.id, form: value }).then(close, () => {});
    },
  });

  return (
    <DrawerForm
      title="Edit order"
      description={order.packageName}
      isSaving={update.isPending}
      onSubmit={form.handleSubmit}
      close={close}
    >
      <form.Field name="name">
        {(field) => (
          <FormField field={field} label="Name">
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
      <form.Field name="phone">
        {(field) => (
          <FormField field={field} label="Phone">
            {(control) => (
              <Input
                {...control}
                type="tel"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="qty">
        {(field) => (
          <FormField
            field={field}
            label="Quantity"
            hint={`${formatNaira(order.unitPriceKobo)} each${
              field.state.value > 0
                ? `, ${formatNaira(order.unitPriceKobo * Math.round(field.state.value))} in total`
                : ''
            }`}
          >
            {(control) => (
              <NumberInput
                {...control}
                inputMode="numeric"
                min={1}
                value={field.state.value}
                onChange={field.handleChange}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="amountPaid">
        {(field) => (
          <FormField
            field={field}
            label="Paid so far (₦)"
            hint="Only change this to correct a mistake. Use Record payment for new money."
          >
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
      <form.Field name="adminNote">
        {(field) => (
          <FormField field={field} label="Note, only seen here (optional)">
            {(control) => (
              <Textarea
                {...control}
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
