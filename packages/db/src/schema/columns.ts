import { integer, text } from 'drizzle-orm/sqlite-core';
import { ulid } from '../ulid.ts';

const now = () => new Date().toISOString();

/** On every table. Times are UTC ISO strings. */
export const base = {
  id: text()
    .primaryKey()
    .$defaultFn(() => ulid()),
  createdAt: text().notNull().$defaultFn(now),
  updatedAt: text().notNull().$defaultFn(now).$onUpdateFn(now),
};

/** Deleting in the admin sets this, so Undo can clear it. */
export const softDelete = { deletedAt: text() };

/** Marks made-up rows, so they can be purged before launch. */
export const sample = { isSample: integer({ mode: 'boolean' }).notNull().default(false) };

export const sortable = { sort: integer().notNull().default(0) };

export const image = { imageKey: text(), imageAlt: text().notNull().default('') };

export const flag = (initial: boolean) => integer({ mode: 'boolean' }).notNull().default(initial);
