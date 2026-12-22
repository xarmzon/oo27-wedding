import { generateKeyPair, type JWTPayload, SignJWT } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { devAdminEmail, readAccessToken, verifyAdmin } from './verify-admin.ts';

const teamDomain = 'https://team.cloudflareaccess.com';
const config = {
  teamDomain,
  audience: 'aud-1',
  adminEmails: 'Sayo@example.com, kayode@example.com',
};

let keys: CryptoKeyPair;
let strangerKeys: CryptoKeyPair;
beforeAll(async () => {
  [keys, strangerKeys] = await Promise.all([generateKeyPair('RS256'), generateKeyPair('RS256')]);
});

type Options = {
  claims?: JWTPayload;
  issuer?: string;
  audience?: string;
  expires?: string;
  key?: CryptoKey;
};

const sign = ({ claims, issuer, audience, expires, key }: Options = {}) =>
  new SignJWT(claims ?? { email: 'sayo@example.com' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(issuer ?? teamDomain)
    .setAudience(audience ?? config.audience)
    .setExpirationTime(expires ?? '1h')
    .sign(key ?? keys.privateKey);

const check = async (token: string | undefined, settings: Partial<typeof config> = {}) =>
  verifyAdmin(
    new Headers(token ? { 'cf-access-jwt-assertion': token } : {}),
    { ...config, ...settings },
    () => async () => keys.publicKey,
  );

describe('verifyAdmin', () => {
  it('lets a listed email in, whatever its capitals', async () => {
    expect(await check(await sign({ claims: { email: 'SAYO@example.com' } }))).toEqual({
      ok: true,
      email: 'sayo@example.com',
    });
  });

  it('refuses a valid sign-in that is not on the list', async () => {
    const result = await check(await sign({ claims: { email: 'guest@example.com' } }));
    expect(result).toEqual({ ok: false, reason: 'Not on the admin list' });
  });

  it.each([
    ['no token', async () => undefined],
    ['nonsense', async () => 'not.a.token'],
    ['another key', () => sign({ key: strangerKeys.privateKey })],
    ['another application', () => sign({ audience: 'aud-2' })],
    ['another team', () => sign({ issuer: 'https://other.cloudflareaccess.com' })],
    ['an expired token', () => sign({ expires: '-1h' })],
    ['a token without an email', () => sign({ claims: {} })],
  ])('refuses %s', async (_, token) => {
    expect((await check(await token())).ok).toBe(false);
  });

  it('refuses an unsigned token', async () => {
    const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
    const token = `${encode({ alg: 'none' })}.${encode({
      iss: teamDomain,
      aud: config.audience,
      email: 'sayo@example.com',
      exp: 9_999_999_999,
    })}.`;
    expect((await check(token)).ok).toBe(false);
  });

  it.each([{ teamDomain: '' }, { audience: '' }, { adminEmails: '' }, { adminEmails: ' , ' }])(
    'lets nobody in while a setting is missing: %o',
    async (settings) => {
      expect((await check(await sign(), settings)).ok).toBe(false);
    },
  );
});

describe('readAccessToken', () => {
  it('falls back to the cookie', () => {
    expect(readAccessToken(new Headers({ cookie: 'a=1; CF_Authorization=abc.def; b=2' }))).toBe(
      'abc.def',
    );
    expect(readAccessToken(new Headers({ cookie: 'NOT_CF_Authorization=abc' }))).toBeUndefined();
  });
});

describe('devAdminEmail', () => {
  it('is off in a production build, even when the variable is set', () => {
    expect(devAdminEmail(false, 'me@example.com')).toBeUndefined();
    expect(devAdminEmail(true, 'Me@example.com')).toBe('me@example.com');
    expect(devAdminEmail(true, undefined)).toBeUndefined();
  });
});
