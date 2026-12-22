import { formatPhone } from '@oo27/core/phone';
import { type SignupForm, signupFormSchema } from '@oo27/core/signups';
import { Button } from '@oo27/ui/components/button';
import { Checkbox } from '@oo27/ui/components/checkbox';
import { DrawerFooter, DrawerHeader, DrawerTitle } from '@oo27/ui/components/drawer';
import { Field, FieldError, FieldGroup, FieldLabel } from '@oo27/ui/components/field';
import { Input } from '@oo27/ui/components/input';
import { Textarea } from '@oo27/ui/components/textarea';
import { type AnyFieldApi, useForm } from '@tanstack/react-form';
import { type ReactNode, useId } from 'react';
import { OptionSelect } from '../admin/option-select.tsx';
import { statusOptions } from './guest-status.tsx';
import { type Guest, useGuestMutations } from './queries.ts';

function FormField(props: {
  field: AnyFieldApi;
  label: string;
  children: (control: {
    id: string;
    name: string;
    onBlur: () => void;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const { errors } = props.field.state.meta;
  const invalid = errors.length > 0;
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{props.label}</FieldLabel>
      {props.children({
        id,
        name: props.field.name,
        onBlur: props.field.handleBlur,
        'aria-invalid': invalid,
        'aria-describedby': invalid ? `${id}-error` : undefined,
      })}
      {invalid && <FieldError id={`${id}-error`} errors={errors} />}
    </Field>
  );
}

export function GuestForm({ guest, close }: { guest: Guest; close: () => void }) {
  const { update } = useGuestMutations();
  const defaultValues: SignupForm = {
    name: guest.name,
    phone: guest.phoneE164 ? formatPhone(guest.phoneE164) : '',
    partySize: guest.partySize,
    fromCity: guest.fromCity,
    whatsappOptIn: guest.whatsappOptIn,
    status: guest.status,
    adminNote: guest.adminNote ?? '',
  };
  const form = useForm({
    defaultValues,
    validators: { onSubmit: signupFormSchema },
    onSubmit: async ({ value }) => {
      await update.mutateAsync({ id: guest.id, form: value }).then(close, () => {});
    },
  });

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
    >
      <DrawerHeader>
        <DrawerTitle>Edit guest</DrawerTitle>
      </DrawerHeader>
      <FieldGroup className="min-h-0 flex-1 overflow-y-auto p-4">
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
            <FormField field={field} label="Phone (optional)">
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
        <form.Field name="whatsappOptIn">
          {(field) => (
            <FieldLabel className="min-h-11 items-center has-data-checked:bg-transparent">
              <Checkbox
                checked={field.state.value}
                onCheckedChange={(checked) => field.handleChange(checked)}
              />
              Agreed to WhatsApp updates
            </FieldLabel>
          )}
        </form.Field>
        <form.Field name="partySize">
          {(field) => (
            <FormField field={field} label="People">
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={20}
                  value={Number.isNaN(field.state.value) ? '' : field.state.value}
                  onChange={(event) => field.handleChange(event.target.valueAsNumber)}
                />
              )}
            </FormField>
          )}
        </form.Field>
        <form.Field name="fromCity">
          {(field) => (
            <FormField field={field} label="Coming from">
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
        <form.Field name="status">
          {(field) => (
            <FormField field={field} label="Status">
              {(control) => (
                <OptionSelect
                  {...control}
                  className="w-full"
                  value={field.state.value}
                  options={statusOptions}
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
      </FieldGroup>
      <DrawerFooter className="flex-row border-t pt-4">
        <Button type="submit" className="flex-1" disabled={update.isPending}>
          {update.isPending ? 'Saving…' : 'Save'}
        </Button>
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
      </DrawerFooter>
    </form>
  );
}
