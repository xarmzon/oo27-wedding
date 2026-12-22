import {
  type ImageInfo,
  MAX_SIDE,
  type PhotoPurpose,
  readImage,
  SHARE_SIZE,
} from '@oo27/core/photos';
import { maxFileBytes, type StorageShare, storageLimits } from '@oo27/core/storage';
import { type Db, schema, ulid } from '@oo27/db';
import { and, eq, exists, sql } from 'drizzle-orm';

const { storageUsage, storedFiles } = schema;

export type StoragePlan = keyof typeof storageLimits;
type NewFile = {
  share: StorageShare;
  key: string;
  contentType: string;
  width: number;
  height: number;
};

/** Takes the space and records the file in one step, so two uploads can't share the last of it. */
async function reserve(db: Db, plan: StoragePlan, file: NewFile, bytes: number) {
  const id = ulid();
  const now = new Date().toISOString();
  const { share } = file;
  const [, , , rows] = await db.batch([
    db.insert(storageUsage).values({ share }).onConflictDoNothing(),
    db.insert(storedFiles).select(
      db
        .select({
          id: sql<string>`${id}`.as('id'),
          createdAt: sql<string>`${now}`.as('created_at'),
          updatedAt: sql<string>`${now}`.as('updated_at'),
          key: sql<string>`${file.key}`.as('key'),
          share: sql<StorageShare>`${share}`.as('share'),
          status: sql<'reserved'>`'reserved'`.as('status'),
          bytes: sql<number>`${bytes}`.as('bytes'),
          contentType: sql<string>`${file.contentType}`.as('content_type'),
          width: sql<number>`${file.width}`.as('width'),
          height: sql<number>`${file.height}`.as('height'),
        })
        .from(storageUsage)
        .where(
          and(
            eq(storageUsage.share, share),
            sql`${storageUsage.bytes} + ${bytes} <= ${storageLimits[plan][share]}`,
          ),
        ),
    ),
    db
      .update(storageUsage)
      .set({ bytes: sql`${storageUsage.bytes} + ${bytes}` })
      .where(
        and(
          eq(storageUsage.share, share),
          exists(db.select({ id: storedFiles.id }).from(storedFiles).where(eq(storedFiles.id, id))),
        ),
      ),
    db.select({ id: storedFiles.id }).from(storedFiles).where(eq(storedFiles.id, id)),
  ]);
  return rows.length === 1 ? id : null;
}

/** Link previews ask for the exact file, and not every app reads WebP. */
const fits = (purpose: PhotoPurpose, { type, width, height }: ImageInfo) =>
  purpose === 'share'
    ? type === 'image/jpeg' && width === SHARE_SIZE.width && height === SHARE_SIZE.height
    : Math.max(width, height) <= MAX_SIDE;

export type StoreResult = { ok: true; key: string } | { ok: false; reason: 'full' | 'invalid' };

export async function storeCouplePhoto(
  db: Db,
  bucket: R2Bucket,
  plan: StoragePlan,
  purpose: PhotoPurpose,
  bytes: Uint8Array,
): Promise<StoreResult> {
  const share = 'couple';
  const image = bytes.length <= maxFileBytes[share] ? readImage(bytes) : null;
  if (!image || image.hasMetadata || !fits(purpose, image)) {
    return { ok: false, reason: 'invalid' };
  }
  const { type: contentType, width, height } = image;
  const key = `content/${purpose}/${ulid()}.${contentType === 'image/webp' ? 'webp' : 'jpg'}`;
  const id = await reserve(db, plan, { share, key, contentType, width, height }, bytes.length);
  if (!id) return { ok: false, reason: 'full' };

  try {
    await bucket.put(key, bytes, { httpMetadata: { contentType } });
  } catch (error) {
    await db.batch([
      db.delete(storedFiles).where(eq(storedFiles.id, id)),
      db
        .update(storageUsage)
        .set({ bytes: sql`${storageUsage.bytes} - ${bytes.length}` })
        .where(eq(storageUsage.share, share)),
    ]);
    throw error;
  }
  await db.update(storedFiles).set({ status: 'stored' }).where(eq(storedFiles.id, id));
  return { ok: true, key };
}

export async function getStorage(db: Db, plan: StoragePlan) {
  const rows = await db.select().from(storageUsage);
  const used = (share: StorageShare) => rows.find((row) => row.share === share)?.bytes ?? 0;
  const limits = storageLimits[plan];
  return {
    couple: { used: used('couple'), limit: limits.couple },
    guest: { used: used('guest'), limit: limits.guest },
  };
}
