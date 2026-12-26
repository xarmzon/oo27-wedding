import {
  fieldErrors,
  type PublicApi,
  type PublicData,
  type PublicOutput,
  publicApi,
  type Refusal,
  type RefusalBody,
  refusals,
} from '@oo27/core/public-api';
import type { Db } from '@oo27/db';
import { saltedHash } from './hash.ts';
import { isPerson } from './turnstile.ts';

/** Calls that send JSON with a Turnstile token. */
type WriteCall = {
  [Call in keyof PublicApi]: PublicData<Call> extends { turnstile: string } ? Call : never;
}[keyof PublicApi];

export class Refused extends Error {
  constructor(
    readonly reason: Refusal,
    readonly fields?: Record<string, string>,
  ) {
    super(reason);
  }
}

type Guard = {
  db: Db;
  limiter: Pick<RateLimit, 'limit'>;
  turnstileSecret: string | undefined;
  salt: string | undefined;
};
type Run<Call extends WriteCall> = (
  db: Db,
  data: PublicData<Call>,
  ipHash: string,
  /** For anything else that must not be stored as it is, such as the ID of a phone. */
  hash: (text: string) => Promise<string>,
) => Promise<PublicOutput<Call>>;

const noStore = { 'Cache-Control': 'no-store' };

/** Every write from guests goes through these checks: the input, a person, then not too many. */
export async function publicWrite<Call extends WriteCall>(
  call: Call,
  request: Request,
  { db, limiter, turnstileSecret, salt }: Guard,
  run: Run<Call>,
): Promise<Response> {
  const { input, output } = publicApi[call];
  try {
    const checked = input.safeParse(await request.json().catch(() => null));
    if (!checked.success) throw new Refused('invalid', fieldErrors(checked.error));
    if (!turnstileSecret || !salt) throw new Error('TURNSTILE_SECRET and HASH_SALT must be set');

    const ip = request.headers.get('CF-Connecting-IP');
    if (!(await isPerson(checked.data.turnstile, turnstileSecret, ip))) throw new Refused('robot');

    const hash = (text: string) => saltedHash(salt, text);
    const ipHash = await hash(ip ?? '');
    if (!(await limiter.limit({ key: ipHash })).success) throw new Refused('tooMany');

    const result = await run(db, checked.data as PublicData<Call>, ipHash, hash);
    return Response.json(output.parse(result), { headers: noStore });
  } catch (error) {
    if (!(error instanceof Refused)) console.error(`Public call ${call} failed`, error);
    const body: RefusalBody =
      error instanceof Refused
        ? { error: error.reason, fields: error.fields }
        : { error: 'failed' };
    return Response.json(body, { status: refusals[body.error].status, headers: noStore });
  }
}
