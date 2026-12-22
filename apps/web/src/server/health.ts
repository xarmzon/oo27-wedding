import { env } from 'cloudflare:workers';

/** Reads from the database and the photo bucket, to prove both bindings work. */
export async function checkHealth() {
  const [db, media] = await Promise.allSettled([
    env.DB.prepare('select 1').first(),
    env.MEDIA.head('health-check'),
  ]);
  const result = { db: db.status === 'fulfilled', media: media.status === 'fulfilled' };
  return { ok: result.db && result.media, ...result };
}
