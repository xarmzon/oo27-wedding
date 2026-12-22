import { packageFormSchema, type PackageForm as Values } from '@oo27/core/aso-ebi';
import { Button } from '@oo27/ui/components/button';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { PlusIcon } from 'lucide-react';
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
      await save.mutateAsync({ id: item?.id, form: value }).then(close, () => {});
    },
  });

  return (
    <form.AppForm>
      <DrawerForm title={item ? 'Edit package' : 'Add package'}>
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
        <form.Field name="swatches" mode="array">
          {(list) => (
            <fieldset className="grid gap-3">
              <legend className="mb-2 font-medium text-sm">Colours, up to 2</legend>
              {list.state.value.map((_, i) => (
                <form.AppField key={i} name={`swatches[${i}]`}>
                  {(field) => (
                    <field.ColourField
                      label={`Colour ${i + 1}`}
                      onRemove={() => list.removeValue(i)}
                    />
                  )}
                </form.AppField>
              ))}
              {list.state.value.length < 2 && (
                <Button
                  variant="outline"
                  className="w-fit"
                  onClick={() => list.pushValue('#D9A3BE')}
                >
                  <PlusIcon />
                  Add colour
                </Button>
              )}
            </fieldset>
          )}
        </form.Field>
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
