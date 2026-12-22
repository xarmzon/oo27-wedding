import { z } from 'zod';
import { signupStatuses } from './enums.ts';
import { numberText } from './numbers.ts';
import { normalisePhone } from './phone.ts';

export const signupSorts = ['date', 'name', 'party'] as const;
export const SIGNUPS_PER_PAGE = 50;

/** The filters in the address bar. A value that makes no sense is ignored, so old links work. */
export const signupSearchSchema = z.object({
  q: z.coerce.string().trim().max(80).optional().catch(undefined),
  city: z.coerce.string().max(80).optional().catch(undefined),
  status: z.enum(signupStatuses).optional().catch(undefined),
  whatsapp: z.enum(['yes', 'no']).optional().catch(undefined),
  sort: z.enum(signupSorts).catch('date'),
  dir: z.enum(['asc', 'desc']).catch('desc'),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type SignupSearch = z.output<typeof signupSearchSchema>;

const id = z.ulid();
/** No more than a page at a time. D1 allows 100 values in one query. */
export const signupIdsSchema = z.array(id).min(1).max(SIGNUPS_PER_PAGE);

export const signupFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(80, 'Use 80 characters or fewer'),
    phone: z
      .string()
      .trim()
      .refine((value) => value === '' || normalisePhone(value) !== null, 'Enter a full number'),
    partySize: numberText(
      z
        .number('Enter a number')
        .int('Enter a whole number')
        .min(1, 'At least 1 person')
        .max(20, 'No more than 20 people'),
    ),
    fromCity: z.string().trim().min(1, 'Enter a city').max(80, 'Use 80 characters or fewer'),
    whatsappOptIn: z.boolean(),
    status: z.enum(signupStatuses),
    adminNote: z.string().trim().max(500, 'Use 500 characters or fewer'),
  })
  .refine((form) => !form.whatsappOptIn || form.phone !== '', {
    path: ['phone'],
    message: 'WhatsApp updates need a phone number',
  });
export type SignupForm = z.input<typeof signupFormSchema>;
export type SignupValues = z.output<typeof signupFormSchema>;

export const updateSignupSchema = z.object({ id, form: signupFormSchema });
export const setSignupStatusSchema = z.object({
  ids: signupIdsSchema,
  status: z.enum(signupStatuses),
});
export const mergeSignupsSchema = z.object({ ids: z.array(id).min(2).max(SIGNUPS_PER_PAGE) });
export const exportSignupsSchema = z.object({
  search: signupSearchSchema,
  ids: signupIdsSchema.optional(),
});
