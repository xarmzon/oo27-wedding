import { schema } from '@oo27/db';
import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { serveMedia } from './media.ts';
import { createTestDb } from './services/test-db.ts';

const { env, findAdmin } = vi.hoisted(() => ({
  env: {} as Record<string, unknown>,
  findAdmin: vi.fn<() => Promise<string | null>>(),
}));
vi.mock('cloudflare:workers', () => ({ env, waitUntil: () => {} }));
vi.mock('./auth/find-admin.ts', () => ({ findAdmin }));

const ulid = '01MAFSB1NWDAV9RKMD1KJVJTP1';
const memoryKey = `content/memories/${ulid}.webp`;
const storyKey = `content/story/${ulid}.webp`;

const { db, database, bucket, close } = await createTestDb();
afterAll(close);

const get = (key: string, query = '') =>
  serveMedia(new Request(`https://example.com/media/${key}${query}`), key);

const saveMemory = (unlockAt: string) =>
  db.insert(schema.memories).values({
    n: 1,
    title: 'The first hello',
    text: '',
    unlockAt,
    imageKey: memoryKey,
  });

beforeEach(async () => {
  findAdmin.mockResolvedValue(null);
  vi.stubGlobal('caches', { default: { match: async () => undefined, put: async () => {} } });
  Object.assign(env, {
    DB: database,
    MEDIA: bucket,
    IMAGES: {
      input: () => {
        throw new Error('9422: over the free limit');
      },
    },
  });
  const options = { httpMetadata: { contentType: 'image/webp' } };
  await bucket.put(memoryKey, 'memory', options);
  await bucket.put(storyKey, 'story', options);
  await db.delete(schema.memories);
});

test('a locked memory’s photo is hidden from guests', async () => {
  await saveMemory('2999-01-01T00:00:00.000Z');
  expect((await get(memoryKey)).status).toBe(404);
});

test('a memory photo that is not saved yet is hidden from guests', async () => {
  expect((await get(memoryKey)).status).toBe(404);
});

test('an admin sees a locked photo, and nothing keeps a copy', async () => {
  findAdmin.mockResolvedValue('admin@example.com');
  await saveMemory('2999-01-01T00:00:00.000Z');
  const response = await get(memoryKey);
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  await response.arrayBuffer();
});

test('guests see the photo once the memory opens', async () => {
  await saveMemory('2020-01-01T00:00:00.000Z');
  const response = await get(memoryKey);
  expect(await response.text()).toBe('memory');
  expect(response.headers.get('Cache-Control')).toContain('public');
});

test('a failed resize sends the stored photo, cached for a day', async () => {
  vi.spyOn(console, 'warn').mockImplementationOnce(() => {});
  const response = await get(storyKey, '?w=480');
  expect(await response.text()).toBe('story');
  expect(response.headers.get('Content-Type')).toBe('image/webp');
  expect(response.headers.get('Cache-Control')).toBe('public, max-age=86400');
});

test('only our own photo names are served', async () => {
  await bucket.put('backup.sql', 'secret');
  expect((await get('backup.sql')).status).toBe(404);
});
