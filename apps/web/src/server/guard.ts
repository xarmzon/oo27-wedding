import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';

/** What `publicWrite` needs from this Worker. Production's two secrets are missing until set. */
export function guard() {
  const { TURNSTILE_SECRET, HASH_SALT } = env as Partial<Cloudflare.Env>;
  return {
    db: createDb(env.DB),
    limiter: env.RL_PUBLIC,
    turnstileSecret: TURNSTILE_SECRET,
    salt: HASH_SALT,
  };
}
