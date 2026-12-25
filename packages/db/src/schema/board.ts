import type { TaskStep } from '@oo27/core/board';
import { expenseSides, taskDoers, taskPriorities, taskStatuses } from '@oo27/core/enums';
import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { base, flag, sample, softDelete } from './columns.ts';

/** What the couple still have to do. Only for the admin: never in the snapshot or the public API. */

export const tasks = sqliteTable('tasks', {
  ...base,
  title: text().notNull(),
  details: text(),
  side: text({ enum: expenseSides }).notNull(),
  doer: text({ enum: taskDoers }),
  doerName: text(),
  /** `2027-03-31` */
  dueOn: text(),
  priority: text({ enum: taskPriorities }).notNull().default('normal'),
  status: text({ enum: taskStatuses }).notNull().default('todo'),
  waitingFor: text(),
  checklist: text({ mode: 'json' }).$type<TaskStep[]>().notNull().default([]),
  doneAt: text(),
  ...sample,
  ...softDelete,
});

export const notes = sqliteTable('notes', {
  ...base,
  text: text().notNull(),
  pinned: flag(false),
  ...sample,
  ...softDelete,
});
