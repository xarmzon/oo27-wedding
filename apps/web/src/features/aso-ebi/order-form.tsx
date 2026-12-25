import { orderFormSchema, type OrderForm as Values } from '@oo27/core/aso-ebi';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { formatPhone } from '@oo27/core/phone';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { type Order, useOrderMutations } from './queries.ts';

export function OrderForm({ order, close }: { order: Order; close: () => void }) {
  const { update } = useOrderMutations();
  const defaultValues: Values = {
    name: order.name,
    phone: formatPhone(order.phoneE164),
    qty: String(order.qty),
    amountPaid: formatNumberInput(String(order.amountPaidKobo / 100), 2),
    adminNote: order.adminNote ?? '',
  };
  const form = useAppForm({
    defaultValues,
    validators: { onChange: orderFormSchema },
    onSubmit: async ({ value }) => {
      await update.mutateAsync({ id: order.id, form: value });
      close();
    },
  });
  const price = (qty: string) => {
    const total = formatNaira(order.unitPriceKobo * (parseNumber(qty) ?? 0));
    return `${formatNaira(order.unitPriceKobo)} each, ${total} in total`;
  };

  return (
    <form.AppForm>
      <DrawerForm draft={`order:${order.id}`} title="Edit order" description={order.packageName}>
        <form.AppField name="name">
          {(field) => <field.TextField label="Name" required />}
        </form.AppField>
        <form.AppField name="phone">
          {(field) => <field.TextField label="Phone" type="tel" required />}
        </form.AppField>
        <form.AppField name="qty">
          {(field) => (
            <field.NumberField label="Quantity" required description={price(field.state.value)} />
          )}
        </form.AppField>
        <form.AppField name="amountPaid">
          {(field) => (
            <field.MoneyField
              label="Paid so far"
              required
              description="Only change this to correct a mistake. Use Record payment for new money."
            />
          )}
        </form.AppField>
        <form.AppField name="adminNote">
          {(field) => <field.TextareaField label="Note" description="Only seen here." />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
