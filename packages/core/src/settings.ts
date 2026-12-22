import { z } from 'zod';
import { defaultPaymentMessage, messageTokens } from './aso-ebi.ts';
import { numberText } from './numbers.ts';
import { noPhoto, type Photo, photoSchema } from './photos.ts';
import { fromLagos, toClock, toIsoDay } from './time.ts';

const text = (what: string, max: number) =>
  z.string().trim().min(1, `Enter ${what}`).max(max, `Use ${max} characters or fewer`);
const day = z.iso.date('Choose a date');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a time');

const httpsUrl = z.url({ protocol: /^https$/ });

const wedding = z
  .object({
    day,
    time,
    city: text('a city', 80),
    venue: z.string().trim().max(120, 'Use 120 characters or fewer'),
    venueVisible: z.boolean(),
    invitationReleased: z.boolean(),
  })
  .refine(({ venue, venueVisible }) => venue !== '' || !venueVisible, {
    path: ['venue'],
    message: 'Enter the venue, or stop showing it',
  });

const onTheDay = z.object({
  streamUrl: z
    .string()
    .trim()
    .max(300, 'Use 300 characters or fewer')
    .refine(
      (url) => url === '' || httpsUrl.safeParse(url).success,
      'Paste the whole link, starting with https://',
    ),
  streamDay: day,
  streamTime: time,
  uploadsDay: day,
  uploadsTime: time,
});

const gifts = z.object({
  accountName: text('the account name', 80),
  bankName: text('the bank', 60),
  accountNumber: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ''))
    .pipe(z.string().regex(/^\d{10}$/, 'An account number has 10 digits')),
  visible: z.boolean(),
});

const signups = z.object({
  goingCountOffset: numberText(
    z
      .number('Enter a number, or 0')
      .int('Enter a whole number')
      .min(0, 'Enter 0 or more')
      .max(1000, 'No more than 1,000'),
  ),
  maxParty: numberText(
    z
      .number('Enter a number')
      .int('Enter a whole number')
      .min(1, 'At least 1')
      .max(20, 'No more than 20'),
  ),
  fromOptions: z
    .array(text('a place', 40))
    .min(1, 'Add a place')
    .max(12, 'Use 12 places or fewer')
    .refine((all) => {
      const filled = all.filter(Boolean).map((place) => place.toLowerCase());
      return new Set(filled).size === filled.length;
    }, 'Two places are the same'),
});

const asoEbi = z.object({
  day,
  message: text('a message', 600).superRefine((message, context) => {
    const known: readonly string[] = messageTokens;
    const wrong = [...message.matchAll(/\{([^{}]*)\}/g)].find(
      ([, name = '']) => !known.includes(name),
    );
    if (wrong) context.addIssue({ code: 'custom', message: `We can’t fill in ${wrong[0]}` });
  }),
});

const sharing = z.object({
  title: text('a title', 70),
  description: text('a description', 200),
  photo: photoSchema,
  shareText: text('a message', 400).refine(
    (message) => message.includes('{url}'),
    'Keep {url}, which becomes the link to the site',
  ),
});

const secret = z.object({ message: text('a message', 400) });

export const settingsForms = { wedding, onTheDay, gifts, signups, asoEbi, sharing, secret };
export type SettingsGroup = keyof typeof settingsForms;
export type SettingsForms = {
  [Group in SettingsGroup]: z.input<(typeof settingsForms)[Group]>;
};

const group = <Name extends string, Form extends z.ZodType>(name: Name, form: Form) =>
  z.object({ group: z.literal(name), form });

export const saveSettingsSchema = z.discriminatedUnion('group', [
  group('wedding', wedding),
  group('onTheDay', onTheDay),
  group('gifts', gifts),
  group('signups', signups),
  group('asoEbi', asoEbi),
  group('sharing', sharing),
  group('secret', secret),
]);
export type SaveSettings = z.output<typeof saveSettingsSchema>;
export type SaveSettingsInput = z.input<typeof saveSettingsSchema>;

/** The rows a form changes. Null removes the row, which means “not set”. */
export function toValues({ group: name, form }: SaveSettings): Record<string, unknown> {
  switch (name) {
    case 'wedding':
      return {
        weddingDateTime: fromLagos(form.day, form.time),
        city: form.city,
        venue: form.venue || null,
        venueVisible: form.venueVisible,
        invitationReleased: form.invitationReleased,
      };
    case 'onTheDay':
      return {
        liveStreamUrl: form.streamUrl || null,
        liveStreamOpensAt: fromLagos(form.streamDay, form.streamTime),
        guestUploadsOpenAt: fromLagos(form.uploadsDay, form.uploadsTime),
      };
    case 'gifts':
      return { bank: form };
    case 'signups':
      return {
        goingCountOffset: form.goingCountOffset,
        signup: { fromOptions: form.fromOptions, maxParty: form.maxParty },
      };
    case 'asoEbi':
      return {
        asoEbiDeadline: new Date(`${form.day}T23:59:59+01:00`).toISOString(),
        asoEbiMessage: form.message,
      };
    case 'sharing':
      return {
        seo: {
          title: form.title,
          description: form.description,
          ogImageKey: form.photo.key || null,
          ogImageAlt: form.photo.key ? form.photo.alt : '',
        },
        shareText: form.shareText,
      };
    case 'secret':
      return { secretMessage: form.message };
  }
}

export const siteTitle = 'Sayo & Kayode · 26 June 2027';
export const siteDescription =
  'Save the date! Oluwasayofunmi & Oluwakayode are getting married on Saturday, 26 June 2027 in Akure.';

const string = (value: unknown) => (typeof value === 'string' ? value : '');
const moment = (value: unknown) => {
  const known = string(value);
  return known === ''
    ? { day: '', time: '' }
    : { day: toIsoDay(new Date(known)), time: toClock(known) };
};
const record = (value: unknown) => (value ?? {}) as Record<string, unknown>;

/** What each form starts with. Anything missing or damaged comes out empty, to fill in again. */
export function toForms(values: Record<string, unknown>): SettingsForms {
  const stream = moment(values.liveStreamOpensAt);
  const uploads = moment(values.guestUploadsOpenAt);
  const [bank, signup, seo] = [record(values.bank), record(values.signup), record(values.seo)];
  const key = string(seo.ogImageKey);
  const photo: Photo = key ? { key, alt: string(seo.ogImageAlt) } : noPhoto;
  return {
    wedding: {
      ...moment(values.weddingDateTime),
      city: string(values.city),
      venue: string(values.venue),
      venueVisible: values.venueVisible === true,
      invitationReleased: values.invitationReleased === true,
    },
    onTheDay: {
      streamUrl: string(values.liveStreamUrl),
      streamDay: stream.day,
      streamTime: stream.time,
      uploadsDay: uploads.day,
      uploadsTime: uploads.time,
    },
    gifts: {
      accountName: string(bank.accountName),
      bankName: string(bank.bankName),
      accountNumber: string(bank.accountNumber),
      visible: bank.visible === true,
    },
    signups: {
      goingCountOffset: String(values.goingCountOffset ?? 0),
      maxParty: String(signup.maxParty ?? ''),
      fromOptions: z.array(z.string()).safeParse(signup.fromOptions).data ?? [],
    },
    asoEbi: {
      day: moment(values.asoEbiDeadline).day,
      message: string(values.asoEbiMessage) || defaultPaymentMessage,
    },
    sharing: {
      title: string(seo.title) || siteTitle,
      description: string(seo.description) || siteDescription,
      photo,
      shareText: string(values.shareText),
    },
    secret: { message: string(values.secretMessage) },
  };
}
