import {
  type PublicCall,
  type PublicInput,
  type PublicOutput,
  publicApi,
  refusalSchema,
  refusals,
} from '@oo27/core/public-api';

export const NOT_ONLINE = 'We couldn’t reach the site. Check your connection and try again.';

/** Sends a form. The message of an error it throws is for the guest. */
export async function send<Call extends PublicCall>(
  call: Call,
  input: PublicInput<Call>,
): Promise<PublicOutput<Call>> {
  const { path, method } = publicApi[call];
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }).catch(() => {
    throw new Error(NOT_ONLINE);
  });
  const body = await response.json().catch(() => null);
  if (response.ok) return body as PublicOutput<Call>;
  const { error, fields } = refusalSchema.safeParse(body).data ?? { error: 'failed' as const };
  throw new Error(Object.values(fields ?? {})[0] ?? refusals[error].message);
}
