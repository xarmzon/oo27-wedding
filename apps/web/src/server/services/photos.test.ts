import { readFileSync } from 'node:fs';
import { storageLimits } from '@oo27/core/storage';
import { type Db, schema } from '@oo27/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cleanStorage } from './clean-storage.ts';
import { getStorage, storeCouplePhoto } from './photos.ts';
import { createTestDb } from './test-db.ts';

const { moments, publishLog, storageUsage, storedFiles } = schema;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const limit = storageLimits.preview.couple;
const photo = new Uint8Array(
  readFileSync(new URL('../../../../../design/assets/couple-green.jpg', import.meta.url)),
);

let db: Db;
let bucket: R2Bucket;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, bucket, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([
    db.delete(storedFiles),
    db.delete(storageUsage),
    db.delete(moments),
    db.delete(publishLog),
  ]);
  for (const { key } of (await bucket.list()).objects) await bucket.delete(key);
});

const store = (bytes = photo, to = bucket) => storeCouplePhoto(db, to, 'preview', 'moments', bytes);
const used = async () => (await getStorage(db, 'preview')).couple.used;
const setUsed = (bytes: number) =>
  db
    .insert(storageUsage)
    .values({ share: 'couple', bytes })
    .onConflictDoUpdate({ target: storageUsage.share, set: { bytes } });
const inBucket = async () => (await bucket.list()).objects.length;

describe('uploads', () => {
  it('stores a photo and counts its size', async () => {
    const result = await store();
    if (!result.ok) throw new Error(result.reason);
    expect(result.key).toMatch(/^content\/moments\/.+\.jpg$/);
    expect((await bucket.head(result.key))?.httpMetadata?.contentType).toBe('image/jpeg');
    expect(await db.select().from(storedFiles)).toMatchObject([
      { key: result.key, status: 'stored', share: 'couple', bytes: photo.length },
    ]);
    expect(await used()).toBe(photo.length);
  });

  it('refuses anything that isn’t a clean photo', async () => {
    const exif = [0xff, 0xe1, 0, 8, 0x45, 0x78, 0x69, 0x66, 0, 0];
    const located = new Uint8Array([...photo.subarray(0, 2), ...exif, ...photo.subarray(2)]);
    const huge = new Uint8Array(2_000_001);
    huge.set(photo);
    for (const bytes of [new TextEncoder().encode('<svg/>'), located, huge]) {
      expect(await store(bytes)).toEqual({ ok: false, reason: 'invalid' });
    }
    expect([await inBucket(), await used()]).toEqual([0, 0]);
  });

  it('fills the share to the last byte, and not one more', async () => {
    await setUsed(limit - photo.length);
    expect((await store()).ok).toBe(true);
    expect(await store()).toEqual({ ok: false, reason: 'full' });
    expect(await used()).toBe(limit);
    expect(await inBucket()).toBe(1);
  });

  it('lets only one of two uploads take the last space', async () => {
    await setUsed(limit - photo.length);
    const results = await Promise.all([store(), store()]);
    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    expect(await used()).toBe(limit);
  });

  it('gives the space back when the upload fails', async () => {
    const broken = { put: () => Promise.reject(new Error('R2 is down')) } as unknown as R2Bucket;
    await expect(store(photo, broken)).rejects.toThrow('R2 is down');
    expect(await used()).toBe(0);
    expect(await db.select().from(storedFiles)).toEqual([]);
  });
});

describe('the nightly job', () => {
  const now = Date.now();
  const nights = async (...days: number[]) => {
    for (const day of days) await cleanStorage(db, bucket, now + day * DAY);
  };
  const upload = async () => {
    const result = await store();
    if (!result.ok) throw new Error(result.reason);
    return result.key;
  };

  it('keeps photos in use, and deletes unused ones after a day', async () => {
    const kept = await upload();
    await upload();
    await db.insert(moments).values({ caption: 'Lagos', imageKey: kept });
    await nights(0);
    expect(await inBucket()).toBe(2);
    await nights(1.1);
    expect((await bucket.list()).objects.map(({ key }) => key)).toEqual([kept]);
    expect(await used()).toBe(photo.length);
  });

  it('keeps a photo that is used again in time', async () => {
    const key = await upload();
    await nights(0);
    await db.insert(moments).values({ caption: 'Lagos', imageKey: key });
    await nights(1.1, 2.2);
    expect(await inBucket()).toBe(1);
    expect((await db.select().from(storedFiles))[0]?.status).toBe('stored');
  });

  it('waits for a publish, because the live site may still show the photo', async () => {
    const publishedAt = (day: number) => ({
      actorEmail: 'kayode@example.com',
      triggeredAt: new Date(now + day * DAY).toISOString(),
      status: 'success',
    });
    await db.insert(publishLog).values(publishedAt(-1));
    await upload();
    await nights(0, 5);
    expect(await inBucket()).toBe(1);
    await db.insert(publishLog).values(publishedAt(6));
    await nights(7);
    expect(await inBucket()).toBe(0);
  });

  it('corrects the total, and removes files and rows that lost each other', async () => {
    const key = await upload();
    await bucket.delete(key);
    await bucket.put('content/moments/stray.webp', photo);
    await bucket.put('something-else', photo);
    await setUsed(999);
    await nights(2);
    expect((await bucket.list()).objects.map((object) => object.key)).toEqual(['something-else']);
    expect(await db.select().from(storedFiles).where(eq(storedFiles.key, key))).toEqual([]);
    expect(await used()).toBe(0);
  });
});
