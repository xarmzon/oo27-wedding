import { type JWTVerifyGetKey, jwtVerify } from 'jose';

export type AccessConfig = {
  teamDomain: string | undefined;
  audience: string | undefined;
  /** Comma-separated. A second check on top of the Access policy. */
  adminEmails: string | undefined;
};

export type AdminCheck = { ok: true; email: string } | { ok: false; reason: string };

const refuse = (reason: string): AdminCheck => ({ ok: false, reason });

/** Reads the token Cloudflare Access adds to each request, from its header or its cookie. */
export function readAccessToken(headers: Headers): string | undefined {
  const header = headers.get('cf-access-jwt-assertion');
  if (header) return header;
  return /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(headers.get('cookie') ?? '')?.[1];
}

export const parseEmails = (list: string | undefined) =>
  (list ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

/**
 * Decides whether a request comes from an admin. Anything missing or wrong means no, so an
 * environment without Access set up lets nobody in.
 */
export async function verifyAdmin(
  headers: Headers,
  { teamDomain, audience, adminEmails }: AccessConfig,
  getKey: (teamDomain: string) => JWTVerifyGetKey,
): Promise<AdminCheck> {
  const allowed = parseEmails(adminEmails);
  if (!teamDomain || !audience || allowed.length === 0) return refuse('Access is not set up');

  const token = readAccessToken(headers);
  if (!token) return refuse('No Access token');

  try {
    const { payload } = await jwtVerify(token, getKey(teamDomain), {
      issuer: teamDomain,
      audience,
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'email'],
    });
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    return allowed.includes(email) ? { ok: true, email } : refuse('Not on the admin list');
  } catch {
    return refuse('Invalid Access token');
  }
}

/** The local sign-in shortcut. It needs a development build, so production can never use it. */
export function devAdminEmail(isDev: boolean, email: string | undefined): string | undefined {
  return isDev ? email?.trim().toLowerCase() || undefined : undefined;
}
