import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';

export const getAdminSession = createServerFn()
  .middleware([requireAdmin])
  .handler(({ context }) => ({ email: context.adminEmail }));
