import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/dashboard.ts';

export const getDashboard = createServerFn()
  .middleware([requireAdmin])
  .handler(() => service.getDashboard(createDb(env.DB)));
