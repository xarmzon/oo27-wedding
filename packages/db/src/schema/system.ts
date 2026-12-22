import { storageShares } from '@oo27/core/storage';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { base } from './columns.ts';

export const auditLog = sqliteTable(
  'audit_log',
  {
    ...base,
    actorEmail: text().notNull(),
    action: text().notNull(),
    entity: text().notNull(),
    entityId: text(),
    before: text({ mode: 'json' }).$type<unknown>(),
    after: text({ mode: 'json' }).$type<unknown>(),
  },
  (t) => [
    index('audit_log_created_idx').on(t.createdAt),
    index('audit_log_entity_idx').on(t.entity, t.entityId),
  ],
);

export const publishLog = sqliteTable(
  'publish_log',
  {
    ...base,
    actorEmail: text().notNull(),
    triggeredAt: text().notNull(),
    buildId: text(),
    status: text().notNull(),
    note: text(),
  },
  (t) => [index('publish_log_triggered_idx').on(t.triggeredAt)],
);

/** Always stored in lower case. */
export const bannedTerms = sqliteTable('banned_terms', { ...base, term: text().notNull() }, (t) => [
  uniqueIndex('banned_terms_term_unique').on(t.term),
]);

/** One row per file in R2, so the app always knows how much space is used. */
export const storedFiles = sqliteTable(
  'stored_files',
  {
    ...base,
    key: text().notNull(),
    share: text({ enum: storageShares }).notNull(),
    /**
     * "reserved" until the file has really reached R2. The nightly job turns it to "unused" when
     * nothing points to it, and `updatedAt` is then the time it did.
     */
    status: text({ enum: ['reserved', 'stored', 'unused'] })
      .notNull()
      .default('reserved'),
    bytes: integer().notNull(),
    contentType: text().notNull(),
    width: integer().notNull(),
    height: integer().notNull(),
  },
  (t) => [
    uniqueIndex('stored_files_key_unique').on(t.key),
    index('stored_files_status_idx').on(t.status, t.createdAt),
  ],
);

/** Running total per share. Uploads reserve space here before anything is written to R2. */
export const storageUsage = sqliteTable('storage_usage', {
  share: text({ enum: storageShares }).primaryKey(),
  bytes: integer().notNull().default(0),
});
