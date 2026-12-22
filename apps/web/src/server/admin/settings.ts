import { env } from 'cloudflare:workers';
import { saveSettingsSchema } from '@oo27/core/settings';
import { createDb } from '@oo27/db';
import { createServerFn } from '@tanstack/react-start';
import { listAdmins } from '../auth/find-admin.ts';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/settings.ts';

export const getSettings = createServerFn()
  .middleware([requireAdmin])
  .handler(async ({ context }) => ({
    forms: await service.getSettings(createDb(env.DB)),
    admins: listAdmins(),
    you: context.adminEmail,
  }));

export const saveSettings = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveSettingsSchema)
  .handler(({ data, context }) => service.saveSettings(createDb(env.DB), context.adminEmail, data));
