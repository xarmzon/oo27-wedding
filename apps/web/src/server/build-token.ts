import { timingSafeEqual } from 'node:crypto';

/** Compares hashes, so the time it takes says nothing about the token. No token set refuses all. */
export async function isBuildToken(given: string | null, expected: string | undefined) {
  if (!given || !expected) return false;
  const hash = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return timingSafeEqual(await hash(given), await hash(expected));
}
