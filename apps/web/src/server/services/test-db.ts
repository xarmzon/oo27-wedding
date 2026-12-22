import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDb } from '@oo27/db';
import { Miniflare } from 'miniflare';

const migrations = join(import.meta.dirname, '../../../../../packages/db/migrations');

export async function createTestDb() {
  const worker = new Miniflare({
    workers: [
      {
        config: {
          name: 'test',
          compatibilityDate: '2026-12-01',
          // Miniflare refuses to start without a Worker, even though only the database is used.
          manifest: {
            mainModule: 'index.js',
            modules: { 'index.js': { type: 'esm', contents: 'export default {}' } },
          },
          env: { DB: { type: 'd1', id: 'test' }, MEDIA: { type: 'r2', name: 'test' } },
        },
      },
    ],
  });
  const d1 = await worker.getD1Database('DB');
  for (const file of readdirSync(migrations)
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    const statements = readFileSync(join(migrations, file), 'utf8')
      .replace(/^--.*$/gm, '')
      .split(/;\s*$/m)
      .filter((statement) => statement.trim());
    if (statements.length === 0) continue;
    await d1.batch(statements.map((statement) => d1.prepare(statement)));
  }
  const bucket = (await worker.getR2Bucket('MEDIA')) as unknown as R2Bucket;
  const database = d1 as unknown as D1Database;
  return { db: createDb(database), database, bucket, close: () => worker.dispose() };
}
