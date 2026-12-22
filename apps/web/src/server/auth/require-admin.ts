import { env } from 'cloudflare:workers';
import { createMiddleware } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose';
import { devAdminEmail, verifyAdmin } from './verify-admin.ts';

/**
 * ADMIN_EMAILS is a secret on Cloudflare only, and DEV_ADMIN_EMAIL is local only. Without either,
 * everyone is refused. (`typeof env` here would pull the server-only import into the browser build.)
 */
type AdminEnv = Cloudflare.Env & { ADMIN_EMAILS?: string; DEV_ADMIN_EMAIL?: string };

const keySets = new Map<string, JWTVerifyGetKey>();

/** Access's public keys. jose caches them, so keep one set per team between requests. */
function accessKeys(teamDomain: string): JWTVerifyGetKey {
  let keys = keySets.get(teamDomain);
  if (!keys) {
    keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', teamDomain));
    keySets.set(teamDomain, keys);
  }
  return keys;
}

/**
 * Every admin server function must use this. Their requests don't go to /admin, so the Access
 * login page in front of /admin doesn't protect them.
 */
export const requireAdmin = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const config = env as AdminEnv;

  const devEmail = devAdminEmail(import.meta.env.DEV, config.DEV_ADMIN_EMAIL);
  if (devEmail) return next({ context: { adminEmail: devEmail } });

  const check = await verifyAdmin(
    getRequest().headers,
    {
      teamDomain: config.ACCESS_TEAM_DOMAIN,
      audience: config.ACCESS_AUD,
      adminEmails: config.ADMIN_EMAILS,
    },
    accessKeys,
  );
  if (!check.ok) {
    // The reason goes to the logs only. Visitors just learn that they can't come in.
    console.warn(`Admin refused: ${check.reason}`);
    throw new Response('Forbidden', { status: 403 });
  }
  return next({ context: { adminEmail: check.email } });
});
