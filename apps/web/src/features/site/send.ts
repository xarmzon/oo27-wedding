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
  return read(
    fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  );
}

/** Asks for something. The message of an error it throws is for the guest. */
export const ask = <Call extends PublicCall>(
  call: Call,
  input: Record<string, string>,
  signal: AbortSignal,
): Promise<PublicOutput<Call>> =>
  read(fetch(`${publicApi[call].path}?${new URLSearchParams(input)}`, { signal }));

async function read<Call extends PublicCall>(sent: Promise<Response>): Promise<PublicOutput<Call>> {
  const response = await sent.catch(() => {
    throw new Error(NOT_ONLINE);
  });
  const body = await response.json().catch(() => null);
  if (response.ok) return body as PublicOutput<Call>;
  const { error, fields } = refusalSchema.safeParse(body).data ?? { error: 'failed' as const };
  throw new Error(Object.values(fields ?? {})[0] ?? refusals[error].message);
}
