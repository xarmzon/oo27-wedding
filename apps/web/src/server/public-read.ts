import {
  type PublicApi,
  type PublicData,
  type PublicOutput,
  publicApi,
  type Refusal,
  type RefusalBody,
  refusals,
} from '@oo27/core/public-api';

type ReadCall = {
  [Call in keyof PublicApi]: PublicApi[Call]['method'] extends 'GET' ? Call : never;
}[keyof PublicApi];

const refuse = (error: Refusal) =>
  Response.json({ error } satisfies RefusalBody, {
    status: refusals[error].status,
    headers: { 'Cache-Control': 'no-store' },
  });

/** Answers a call that changes nothing. Its input is in the address. */
export async function publicRead<Call extends ReadCall>(
  call: Call,
  request: Request,
  run: (data: PublicData<Call>) => Promise<PublicOutput<Call>>,
  cacheControl = 'no-store',
): Promise<Response> {
  const { input, output } = publicApi[call];
  const checked = input.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!checked.success) return refuse('invalid');
  try {
    const result = output.parse(await run(checked.data as PublicData<Call>));
    return Response.json(result, { headers: { 'Cache-Control': cacheControl } });
  } catch (error) {
    console.error(`Public call ${call} failed`, error);
    return refuse('failed');
  }
}
