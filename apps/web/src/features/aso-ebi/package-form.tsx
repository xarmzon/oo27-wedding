import { packageFormSchema, type PackageForm as Values } from '@oo27/core/aso-ebi';
import { Button } from '@oo27/ui/components/button';
import { FieldLabel } from '@oo27/ui/components/field';
import { Input } from '@oo27/ui/components/input';
import { Switch } from '@oo27/ui/components/switch';
import { Textarea } from '@oo27/ui/components/textarea';
import { useForm } from '@tanstack/react-form';
import { PlusIcon, XIcon } from 'lucide-react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { FormField } from '../admin/form-field.tsx';
import { NumberInput } from '../admin/number-input.tsx';
import { toForm } from './packages-tab.tsx';
import { type AsoPackage, usePackageMutations } from './queries.ts';

const empty: Values = {
  name: '',
  description: '',
  price: Number.NaN,
  swatches: ['#D8BE93'],
  yardsPerUnit: null,
  stockLimit: null,
  active: true,
};
const orNone = (value: number) => (Number.isNaN(value) ? null : value);
const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

export function PackageForm({ item, close }: { item?: AsoPackage; close: () => void }) {
  const { save } = usePackageMutations();
  const form = useForm({
    defaultValues: item ? toForm(item) : empty,
    validators: { onSubmit: packageFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ id: item?.id, form: value }).then(close, () => {});
    },
  });

  return (
    <DrawerForm
      title={item ? 'Edit package' : 'Add package'}
      isSaving={save.isPending}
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
      <form.Field name="description">
        {(field) => (
          <FormField field={field} label="Description">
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
      <form.Field name="price">
        {(field) => (
          <FormField
            field={field}
            label="Price (₦)"
            hint={item?.orders ? 'Orders already made keep their old price.' : undefined}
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
      <form.Field name="swatches" mode="array">
        {(list) => (
          <fieldset className="grid gap-3">
            <legend className="mb-2 font-medium text-sm">Colours (up to 2)</legend>
            {list.state.value.map((_, i) => (
              <form.Field key={i} name={`swatches[${i}]`}>
                {(field) => (
                  <FormField field={field} label={`Colour ${i + 1}`}>
                    {(control) => (
                      <div className="flex gap-2">
                        <input
                          type="color"
                          aria-label={`Pick colour ${i + 1}`}
                          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border bg-card p-1"
                          value={isHex(field.state.value) ? field.state.value : '#ffffff'}
                          onChange={(event) => field.handleChange(event.target.value.toUpperCase())}
                        />
                        <Input
                          {...control}
                          spellCheck={false}
                          value={field.state.value}
                          onChange={(event) => field.handleChange(event.target.value.trim())}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove colour ${i + 1}`}
                          onClick={() => list.removeValue(i)}
                        >
                          <XIcon />
                        </Button>
                      </div>
                    )}
                  </FormField>
                )}
              </form.Field>
            ))}
            {list.state.value.length < 2 && (
              <Button variant="outline" className="w-fit" onClick={() => list.pushValue('#D9A3BE')}>
                <PlusIcon />
                Add colour
              </Button>
            )}
          </fieldset>
        )}
      </form.Field>
      <form.Field name="yardsPerUnit">
        {(field) => (
          <FormField
            field={field}
            label="Yards for each unit (optional)"
            hint="Used to work out how much fabric to buy."
          >
            {(control) => (
              <NumberInput
                {...control}
                inputMode="numeric"
                min={1}
                value={field.state.value}
                onChange={(value) => field.handleChange(orNone(value))}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="stockLimit">
        {(field) => (
          <FormField
            field={field}
            label="Most you can sell (optional)"
            hint="Leave empty for no limit."
          >
            {(control) => (
              <NumberInput
                {...control}
                inputMode="numeric"
                min={1}
                value={field.state.value}
                onChange={(value) => field.handleChange(orNone(value))}
              />
            )}
          </FormField>
        )}
      </form.Field>
      <form.Field name="active">
        {(field) => (
          <FieldLabel className="min-h-11 items-center justify-between has-data-checked:bg-transparent">
            Show on the site
            <Switch checked={field.state.value} onCheckedChange={field.handleChange} />
          </FieldLabel>
        )}
      </form.Field>
    </DrawerForm>
  );
}
