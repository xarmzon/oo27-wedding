import { photoSchema } from '@oo27/core/photos';
import { storageShares } from '@oo27/core/storage';
import { type Db, schema } from '@oo27/db';
import { desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';

const { memories, moments, publishLog, puzzleImages, settings, squadMembers } = schema;
const { guestUploads, storageUsage, storedFiles, storyMilestones } = schema;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const CHUNK = 90;
const chunks = <Item>(items: Item[]) =>
  Array.from({ length: Math.ceil(items.length / CHUNK) }, (_, i) =>
    items.slice(i * CHUNK, (i + 1) * CHUNK),
  );

async function usedKeys(db: Db): Promise<Set<string>> {
  const [story, vault, moment, squad, puzzle, guest, values] = await db.batch([
    db
      .select({ key: storyMilestones.imageKey })
      .from(storyMilestones)
      .where(isNull(storyMilestones.deletedAt)),
    db.select({ key: memories.imageKey }).from(memories).where(isNotNull(memories.imageKey)),
    db.select({ key: moments.imageKey }).from(moments).where(isNull(moments.deletedAt)),
    db
      .select({ key: squadMembers.imageKey })
      .from(squadMembers)
      .where(isNull(squadMembers.deletedAt)),
    db.select({ key: puzzleImages.imageKey }).from(puzzleImages),
    db.select({ key: guestUploads.imageKey }).from(guestUploads),
    db.select({ key: settings.key, value: settings.value }).from(settings),
  ]);
  const keys = [...story, ...vault, ...moment, ...squad, ...puzzle, ...guest].map(({ key }) => key);
  for (const { key, value } of values) {
    if (key === 'heroPhoto') keys.push(photoSchema.safeParse(value).data?.key ?? null);
    if (key === 'seo')
      keys.push((value as { ogImageKey?: string | null } | null)?.ogImageKey ?? null);
  }
  return new Set(keys.filter((key) => key !== null));
}

async function filesInBucket(bucket: R2Bucket) {
  const files = new Map<string, R2Object>();
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ cursor });
    for (const object of page.objects) files.set(object.key, object);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return files;
}

/**
 * Runs every night. A photo that nothing uses is marked first, and deleted a day later at the
 * earliest. If the site has been published, it also waits for a publish after the mark, because the
 * live pages may still show it.
 */
export async function cleanStorage(db: Db, bucket: R2Bucket, now = Date.now()) {
  const before = (age: number) => new Date(now - age).toISOString();
  const [used, objects, files, [published]] = await Promise.all([
    usedKeys(db),
    filesInBucket(bucket),
    db.select().from(storedFiles),
    db.select().from(publishLog).orderBy(desc(publishLog.triggeredAt)).limit(1),
  ]);
  const siteHasMovedOn = (since: string) =>
    !published || (published.triggeredAt > since && published.triggeredAt < before(HOUR));

  const gone = files.filter((file) => !objects.has(file.key) && file.createdAt < before(DAY));
  const expired = files.filter(
    (file) =>
      objects.has(file.key) &&
      !used.has(file.key) &&
      file.status === 'unused' &&
      file.updatedAt < before(DAY) &&
      siteHasMovedOn(file.updatedAt),
  );
  const known = new Set(files.map(({ key }) => key));
  const strays = [...objects.values()].filter(
    ({ key, uploaded }) =>
      /^(content|guest)\//.test(key) && !known.has(key) && uploaded.getTime() < now - DAY,
  );

  const doomed = [...expired, ...strays].map(({ key }) => key);
  for (const keys of chunks(doomed)) await bucket.delete(keys);

  const stamp = new Date(now).toISOString();
  const mark = (status: 'stored' | 'unused', list: typeof files) =>
    chunks(list.map(({ id }) => id)).map((ids) =>
      db.update(storedFiles).set({ status, updatedAt: stamp }).where(inArray(storedFiles.id, ids)),
    );
  await db.batch([
    db
      .insert(storageUsage)
      .values(storageShares.map((share) => ({ share })))
      .onConflictDoNothing(),
    ...chunks([...gone, ...expired].map(({ id }) => id)).map((ids) =>
      db.delete(storedFiles).where(inArray(storedFiles.id, ids)),
    ),
    ...mark(
      'unused',
      files.filter(({ key, status }) => !used.has(key) && status !== 'unused' && objects.has(key)),
    ),
    ...mark(
      'stored',
      files.filter(({ key, status }) => used.has(key) && status !== 'stored' && objects.has(key)),
    ),
    ...storageShares.map((share) =>
      db
        .update(storageUsage)
        .set({
          bytes: sql`(select coalesce(sum(${storedFiles.bytes}), 0) from ${storedFiles} where ${storedFiles.share} = ${share})`,
        })
        .where(eq(storageUsage.share, share)),
    ),
  ]);
  return { deleted: doomed.length, missing: gone.length, files: files.length };
}
