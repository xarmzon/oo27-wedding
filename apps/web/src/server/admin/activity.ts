import { env } from 'cloudflare:workers';
import { activitySearchSchema } from '@oo27/core/activity';
import { createDb } from '@oo27/db';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/activity.ts';

export const listActivity = createServerFn()
  .middleware([requireAdmin])
  .validator(activitySearchSchema)
  .handler(({ data }) => service.listActivity(createDb(env.DB), data));
