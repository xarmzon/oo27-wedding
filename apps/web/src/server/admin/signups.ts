import { env } from 'cloudflare:workers';
import {
  exportSignupsSchema,
  mergeSignupsSchema,
  setSignupStatusSchema,
  signupIdsSchema,
  signupSearchSchema,
  updateSignupSchema,
} from '@oo27/core/signups';
import { createDb } from '@oo27/db';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/signups.ts';

export const listSignups = createServerFn()
  .middleware([requireAdmin])
  .validator(signupSearchSchema)
  .handler(({ data }) => service.listSignups(createDb(env.DB), data));

export const findDuplicates = createServerFn()
  .middleware([requireAdmin])
  .validator(signupIdsSchema.element)
  .handler(({ data }) => service.findDuplicates(createDb(env.DB), data));

export const updateSignup = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(updateSignupSchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.updateSignup(db, context.adminEmail, data.id, data.form))) throw notFound();
  });

export const setSignupStatus = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(setSignupStatusSchema)
  .handler(({ data, context }) =>
    service.setSignupStatus(createDb(env.DB), context.adminEmail, data.ids, data.status),
  );

export const removeSignups = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(signupIdsSchema)
  .handler(({ data, context }) =>
    service.removeSignups(createDb(env.DB), context.adminEmail, data),
  );

export const restoreSignups = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(signupIdsSchema)
  .handler(({ data, context }) =>
    service.restoreSignups(createDb(env.DB), context.adminEmail, data),
  );

export const mergeSignups = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(mergeSignupsSchema)
  .handler(({ data, context }) =>
    service.mergeSignups(createDb(env.DB), context.adminEmail, data.ids),
  );

export const exportSignups = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(exportSignupsSchema)
  .handler(({ data }) => service.exportSignups(createDb(env.DB), data.search, data.ids));

export const whatsappNumbers = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(exportSignupsSchema)
  .handler(({ data }) => service.whatsappNumbers(createDb(env.DB), data.search, data.ids));
