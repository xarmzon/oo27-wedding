import { env, waitUntil } from 'cloudflare:workers';
import { type PhotoWidth, photoWidths } from '@oo27/core/photo-url';
import { isPhotoKey } from '@oo27/core/photos';
import { createDb, schema } from '@oo27/db';
import { eq } from 'drizzle-orm';
import { findAdmin } from './auth/find-admin.ts';

const YEAR = 'public, max-age=31536000, immutable';
/** The full-size stand-in for a failed resize. Shorter, so the small one is tried again. */
const DAY = 'public, max-age=86400';
const PRIVATE = 'private, no-store';

type Format = 'image/avif' | 'image/webp' | 'image/jpeg';

const notFound = () =>
  new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

function bestFormat(accept: string): Format {
  if (accept.includes('image/avif')) return 'image/avif';
  return accept.includes('image/webp') ? 'image/webp' : 'image/jpeg';
}

/** A memory's photo stays secret until it opens, and so does one that isn't saved to a memory yet. */
async function isLocked(key: string) {
  if (!key.startsWith('content/memories/')) return false;
  const rows = await createDb(env.DB)
    .select({ unlockAt: schema.memories.unlockAt })
    .from(schema.memories)
    .where(eq(schema.memories.imageKey, key));
  const now = new Date().toISOString();
  return !rows.some(({ unlockAt }) => unlockAt <= now);
}

async function resize(object: R2ObjectBody, width: PhotoWidth, format: Format) {
  const result = await env.IMAGES.input(object.body)
    .transform({ width, fit: 'scale-down' })
    .output({ format, quality: format === 'image/avif' ? 60 : 80 });
  return result.response();
}

/** Sends a stored photo, resized when `?w=` is one of our widths. */
export async function serveMedia(request: Request, key: string): Promise<Response> {
  if (!isPhotoKey(key)) return notFound();
  const url = new URL(request.url);
  const width = photoWidths.find((known) => String(known) === url.searchParams.get('w'));
  const format = bestFormat(request.headers.get('Accept') ?? '');

  const locked = await isLocked(key);
  if (locked && !(await findAdmin(request.headers))) return notFound();

  const cache = locked ? null : (caches as unknown as { default: Cache }).default;
  const cacheKey = new URL(`/media/${key}${width ? `?w=${width}&as=${format}` : ''}`, url).href;
  const cached = await cache?.match(cacheKey);
  if (cached) return new Response(cached.body, cached);

  const object = await env.MEDIA.get(key);
  if (!object) return notFound();

  const send = (body: BodyInit | null, type: string, caching: string) =>
    new Response(body, {
      headers: {
        'Content-Type': type,
        'Cache-Control': locked ? PRIVATE : caching,
        ...(width && { Vary: 'Accept' }),
      },
    });

  let response: Response | null = null;
  if (width) {
    try {
      response = send((await resize(object, width, format)).body, format, YEAR);
    } catch (error) {
      // Past the free monthly limit, or the resizer is down. The stored photo still works.
      console.warn('Photo not resized', error);
    }
  }
  if (!response) {
    const original = object.bodyUsed ? await env.MEDIA.get(key) : object;
    if (!original) return notFound();
    const type = original.httpMetadata?.contentType ?? 'application/octet-stream';
    response = send(original.body, type, width ? DAY : YEAR);
  }
  if (cache) waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}
