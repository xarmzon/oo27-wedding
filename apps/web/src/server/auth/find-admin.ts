import { env } from 'cloudflare:workers';
import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose';
import { devAdminEmail, parseEmails, verifyAdmin } from './verify-admin.ts';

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

export function listAdmins(): string[] {
  const config = env as AdminEnv;
  const devEmail = devAdminEmail(import.meta.env.DEV, config.DEV_ADMIN_EMAIL);
  return devEmail ? [devEmail] : parseEmails(config.ADMIN_EMAILS);
}

/** The admin behind these headers, or null for anyone else. */
export async function findAdmin(headers: Headers): Promise<string | null> {
  const config = env as AdminEnv;

  const devEmail = devAdminEmail(import.meta.env.DEV, config.DEV_ADMIN_EMAIL);
  if (devEmail) return devEmail;

  const check = await verifyAdmin(
    headers,
    {
      teamDomain: config.ACCESS_TEAM_DOMAIN,
      audience: config.ACCESS_AUD,
      adminEmails: config.ADMIN_EMAILS,
    },
    accessKeys,
  );
  if (check.ok) return check.email;
  // The reason goes to the logs only. Visitors just learn that they can't come in.
  console.warn(`Admin refused: ${check.reason}`);
  return null;
}
