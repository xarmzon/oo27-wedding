import { packageFormSchema, type PackageForm as Values } from '@oo27/core/aso-ebi';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { toForm } from './packages-tab.tsx';
import { type AsoPackage, usePackageMutations } from './queries.ts';

const empty: Values = {
  name: '',
  description: '',
  price: '',
  swatches: ['#D8BE93'],
  yardsPerUnit: '',
  stockLimit: '',
  active: true,
};

export function PackageForm({ item, close }: { item?: AsoPackage; close: () => void }) {
  const { save } = usePackageMutations();
  const form = useAppForm({
    defaultValues: item ? toForm(item) : empty,
    validators: { onChange: packageFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ id: item?.id, form: value });
      close();
    },
  });

  return (
    <form.AppForm>
      <DrawerForm
        draft={`package:${item?.id ?? 'new'}`}
        title={item ? 'Edit package' : 'Add package'}
      >
        <form.AppField name="name">
          {(field) => <field.TextField label="Name" required />}
        </form.AppField>
        <form.AppField name="description">
          {(field) => <field.TextareaField label="Description" required />}
        </form.AppField>
        <form.AppField name="price">
          {(field) => (
            <field.MoneyField
              label="Price"
              required
              description={item?.orders ? 'Orders already made keep their old price.' : undefined}
            />
          )}
        </form.AppField>
        <form.AppField name="swatches" mode="array">
          {(field) => <field.ColoursField label="Colours, up to 2" max={2} />}
        </form.AppField>
        <form.AppField name="yardsPerUnit">
          {(field) => (
            <field.NumberField
              label="Yards for each unit"
              description="Used to work out how much fabric to buy."
            />
          )}
        </form.AppField>
        <form.AppField name="stockLimit">
          {(field) => (
            <field.NumberField label="Most you can sell" description="Leave empty for no limit." />
          )}
        </form.AppField>
        <form.AppField name="active">
          {(field) => <field.SwitchField label="Show on the site" />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
