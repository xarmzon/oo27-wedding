import { formatPhone } from '@oo27/core/phone';
import { type SignupForm, signupFormSchema } from '@oo27/core/signups';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { statusOptions } from './guest-status.tsx';
import { type Guest, useGuestMutations } from './queries.ts';

export function GuestForm({ guest, close }: { guest: Guest; close: () => void }) {
  const { update } = useGuestMutations();
  const defaultValues: SignupForm = {
    name: guest.name,
    phone: guest.phoneE164 ? formatPhone(guest.phoneE164) : '',
    partySize: String(guest.partySize),
    fromCity: guest.fromCity,
    whatsappOptIn: guest.whatsappOptIn,
    status: guest.status,
    adminNote: guest.adminNote ?? '',
  };
  const form = useAppForm({
    defaultValues,
    validators: { onChange: signupFormSchema },
    onSubmit: async ({ value }) => {
      await update.mutateAsync({ id: guest.id, form: value });
      close();
    },
  });

  return (
    <form.AppForm>
      <DrawerForm draft={`guest:${guest.id}`} title="Edit guest">
        <form.AppField name="name">
          {(field) => <field.TextField label="Name" required />}
        </form.AppField>
        <form.AppField name="phone">
          {(field) => <field.TextField label="Phone" type="tel" />}
        </form.AppField>
        <form.AppField name="whatsappOptIn">
          {(field) => <field.CheckboxField label="Agreed to WhatsApp updates" />}
        </form.AppField>
        <form.AppField name="partySize">
          {(field) => <field.NumberField label="People" required />}
        </form.AppField>
        <form.AppField name="fromCity">
          {(field) => <field.TextField label="Coming from" required />}
        </form.AppField>
        <form.AppField name="status">
          {(field) => <field.SelectField label="Status" options={statusOptions} />}
        </form.AppField>
        <form.AppField name="adminNote">
          {(field) => <field.TextareaField label="Note" description="Only seen here." />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
