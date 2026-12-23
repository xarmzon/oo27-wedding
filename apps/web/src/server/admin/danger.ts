import { env } from 'cloudflare:workers';
import { confirmSchema } from '@oo27/core/danger';
import { createDb } from '@oo27/db';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/danger.ts';

export const getDangerZone = createServerFn()
  .middleware([requireAdmin])
  .handler(() => service.getDangerZone(createDb(env.DB)));

export const exportAll = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(confirmSchema('export'))
  .handler(({ context }) => service.exportAll(createDb(env.DB), context.adminEmail));

export const purgeSamples = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(confirmSchema('purge'))
  .handler(({ context }) => service.purgeSamples(createDb(env.DB), context.adminEmail));

export const anonymiseGuests = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(confirmSchema('anonymise'))
  .handler(async ({ context }) => {
    const isDone = await service.anonymiseGuests(createDb(env.DB), context.adminEmail);
    if (!isDone) throw new Error('The wedding isn’t over yet');
  });
