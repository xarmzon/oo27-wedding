import { createMiddleware } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { findAdmin } from './find-admin.ts';

/**
 * Every admin server function must use this. Their requests don't go to /admin, so the Access
 * login page in front of /admin doesn't protect them.
 */
export const requireAdmin = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const adminEmail = await findAdmin(getRequest().headers);
  if (!adminEmail) throw new Response('Forbidden', { status: 403 });
  return next({ context: { adminEmail } });
});
