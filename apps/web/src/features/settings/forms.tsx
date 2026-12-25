import { messageTokens } from '@oo27/core/aso-ebi';
import { type SaveSettingsInput, type SettingsForms, settingsForms } from '@oo27/core/settings';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { useUpload } from '../photos/queries.ts';
import { bankLine, MessagePreview, SharePreview } from './previews.tsx';
import { useSaveSettings } from './queries.ts';

type Props = { forms: SettingsForms; close: () => void };

function useSubmit(close: () => void) {
  const save = useSaveSettings();
  return async (data: SaveSettingsInput) => {
    await save.mutateAsync(data);
    close();
  };
}

export function WeddingForm({ forms, close }: Props) {
  const submit = useSubmit(close);
  const form = useAppForm({
    defaultValues: forms.wedding,
    validators: { onChange: settingsForms.wedding },
    onSubmit: ({ value }) => submit({ group: 'wedding', form: value }),
  });
  return (
    <form.AppForm>
      <DrawerForm
        draft="settings:wedding"
        title="Wedding"
        description="If the date moves, also change “On the day” and the aso-ebi deadline."
      >
        <form.AppField name="day">
          {(field) => <field.DateField label="Date" required />}
        </form.AppField>
        <form.AppField name="time">
          {(field) => (
            <field.TextField type="time" label="Starts at" required description="Nigerian time." />
          )}
        </form.AppField>
        <form.AppField name="city">
          {(field) => <field.TextField label="City" required />}
        </form.AppField>
        <form.AppField name="venue">
          {(field) => (
            <field.TextField
              label="Venue"
              description="Guests see it only when you show it below."
            />
          )}
        </form.AppField>
        <form.AppField name="venueVisible">
          {(field) => <field.SwitchField label="Show the venue on the site" />}
        </form.AppField>
        <form.AppField name="invitationReleased">
          {(field) => <field.SwitchField label="Let guests open the invitation" />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function OnTheDayForm({ forms, close }: Props) {
  const submit = useSubmit(close);
  const form = useAppForm({
    defaultValues: forms.onTheDay,
    validators: { onChange: settingsForms.onTheDay },
    onSubmit: ({ value }) => submit({ group: 'onTheDay', form: value }),
  });
  return (
    <form.AppForm>
      <DrawerForm
        draft="settings:onTheDay"
        title="On the day"
        description="All times are Nigerian time."
      >
        <form.AppField name="streamUrl">
          {(field) => (
            <field.TextField
              type="url"
              inputMode="url"
              label="Live-stream link"
              description="Leave it empty until you have one."
            />
          )}
        </form.AppField>
        <form.AppField name="streamDay">
          {(field) => <field.DateField label="Show the live stream from" required />}
        </form.AppField>
        <form.AppField name="streamTime">
          {(field) => <field.TextField type="time" label="Live-stream time" required />}
        </form.AppField>
        <form.AppField name="uploadsDay">
          {(field) => <field.DateField label="Let guests add photos from" required />}
        </form.AppField>
        <form.AppField name="uploadsTime">
          {(field) => <field.TextField type="time" label="Guest photos time" required />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function GiftsForm({ forms, close }: Props) {
  const submit = useSubmit(close);
  const form = useAppForm({
    defaultValues: forms.gifts,
    validators: { onChange: settingsForms.gifts },
    onSubmit: ({ value }) => submit({ group: 'gifts', form: value }),
  });
  return (
    <form.AppForm>
      <DrawerForm
        draft="settings:gifts"
        title="Gifts and bank account"
        description="Aso-ebi payment messages use this account too, even when the site doesn’t show it."
      >
        <form.AppField name="bankName">
          {(field) => <field.TextField label="Bank" required />}
        </form.AppField>
        <form.AppField name="accountNumber">
          {(field) => (
            <field.TextField
              label="Account number"
              required
              inputMode="numeric"
              autoComplete="off"
              description="Money goes here, so check every digit."
            />
          )}
        </form.AppField>
        <form.AppField name="accountName">
          {(field) => <field.TextField label="Account name" required />}
        </form.AppField>
        <form.AppField name="visible">
          {(field) => <field.SwitchField label="Show the account on the site" />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function SignupsForm({ forms, close }: Props) {
  const submit = useSubmit(close);
  const form = useAppForm({
    defaultValues: forms.signups,
    validators: { onChange: settingsForms.signups },
    onSubmit: ({ value }) => submit({ group: 'signups', form: value }),
  });
  return (
    <form.AppForm>
      <DrawerForm draft="settings:signups" title="Sign-ups">
        <form.AppField name="maxParty">
          {(field) => (
            <field.NumberField
              label="Most people per sign-up"
              required
              description="Including the person who signs up."
            />
          )}
        </form.AppField>
        <form.AppField name="goingCountOffset">
          {(field) => (
            <field.NumberField
              label="Extra people to count"
              required
              description="Added to the “coming” number on the site, for people who told you in person."
            />
          )}
        </form.AppField>
        <form.AppField name="fromOptions" mode="array">
          {(field) => (
            <field.OptionsField
              label="Where guests come from"
              noun="place"
              description="Travel tips are matched to these names. If you rename one, choose it again in Content, under Travel."
              min={1}
              max={12}
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

export function AsoEbiForm({ forms, close }: Props) {
  const submit = useSubmit(close);
  const form = useAppForm({
    defaultValues: forms.asoEbi,
    validators: { onChange: settingsForms.asoEbi },
    onSubmit: ({ value }) => submit({ group: 'asoEbi', form: value }),
  });
  return (
    <form.AppForm>
      <DrawerForm draft="settings:asoEbi" title="Aso-ebi">
        <form.AppField name="day">
          {(field) => (
            <field.DateField
              label="Last day to order"
              required
              description="Orders close at the end of this day."
            />
          )}
        </form.AppField>
        <form.AppField name="message">
          {(field) => (
            <field.TextareaField
              label="Payment message"
              required
              rows={8}
              description={`We fill these in for each person: ${messageTokens.map((token) => `{${token}}`).join(' ')}`}
            />
          )}
        </form.AppField>
        <form.Subscribe selector={({ values }) => values}>
          {(values) => <MessagePreview {...values} bank={bankLine(forms.gifts)} />}
        </form.Subscribe>
      </DrawerForm>
    </form.AppForm>
  );
}

export function SharingForm({ forms, close }: Props) {
  const submit = useSubmit(close);
  const upload = useUpload('share');
  const form = useAppForm({
    defaultValues: forms.sharing,
    validators: { onChange: settingsForms.sharing },
    onSubmit: ({ value }) => submit({ group: 'sharing', form: value }),
  });
  return (
    <form.AppForm>
      <DrawerForm draft="settings:sharing" title="Sharing and search">
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              label="Page title"
              required
              description="Also shown in the browser tab and on Google."
            />
          )}
        </form.AppField>
        <form.AppField name="description">
          {(field) => <field.TextareaField label="Description" required />}
        </form.AppField>
        <form.AppField name="photo">
          {(field) => (
            <field.PhotoField
              label="Link picture"
              description="A wide photo works best. We cut it to fit, so check the preview below."
              upload={upload}
            />
          )}
        </form.AppField>
        <form.AppField name="shareText">
          {(field) => (
            <field.TextareaField
              label="Share message"
              required
              rows={5}
              description="Guests send this when they tap Share. {url} becomes the link."
            />
          )}
        </form.AppField>
        <form.Subscribe selector={({ values }) => values}>
          {(values) => <SharePreview {...values} />}
        </form.Subscribe>
      </DrawerForm>
    </form.AppForm>
  );
}

export function SecretForm({ forms, close }: Props) {
  const submit = useSubmit(close);
  const form = useAppForm({
    defaultValues: forms.secret,
    validators: { onChange: settingsForms.secret },
    onSubmit: ({ value }) => submit({ group: 'secret', form: value }),
  });
  return (
    <form.AppForm>
      <DrawerForm draft="settings:secret" title="Secret message">
        <form.AppField name="message">
          {(field) => (
            <field.TextareaField
              label="Message"
              required
              rows={8}
              description="For guests who find the hidden surprise on the site."
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
