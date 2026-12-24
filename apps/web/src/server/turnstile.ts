/** Asks Cloudflare whether a person sent the form. A token works once, for five minutes. */
export async function isPerson(token: string, secret: string, ip: string | null) {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, response: token, remoteip: ip ?? undefined }),
    signal: AbortSignal.timeout(10_000),
  });
  const answer = await response.json<{ success: boolean; 'error-codes'?: string[] }>();
  // These mean our own key is wrong. Every guest would be refused, so it must show in the logs.
  if (answer['error-codes']?.some((code) => code.endsWith('-input-secret'))) {
    throw new Error('Turnstile refused TURNSTILE_SECRET');
  }
  return answer.success;
}
