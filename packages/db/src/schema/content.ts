import { travelTabKeys } from '@oo27/core/enums';
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { base, flag, image, softDelete, sortable } from './columns.ts';

/** Written in the admin, and published to the site through the content snapshot. */

export const settings = sqliteTable('settings', {
  key: text().primaryKey(),
  value: text({ mode: 'json' }).$type<unknown>().notNull(),
  updatedBy: text(),
  createdAt: base.createdAt,
  updatedAt: base.updatedAt,
});

export const storyMilestones = sqliteTable('story_milestones', {
  ...base,
  eyebrow: text().notNull(),
  title: text().notNull(),
  text: text().notNull(),
  ...image,
  ...sortable,
  visible: flag(true),
  ...softDelete,
});

export const memories = sqliteTable(
  'memories',
  {
    ...base,
    n: integer().notNull(),
    title: text().notNull(),
    text: text().notNull(),
    ...image,
    unlockAt: text().notNull(),
    visible: flag(true),
  },
  (t) => [uniqueIndex('memories_n_unique').on(t.n)],
);

export const moments = sqliteTable('moments', {
  ...base,
  caption: text().notNull(),
  ...image,
  ...sortable,
  visible: flag(true),
  ...softDelete,
});

export const squadMembers = sqliteTable('squad_members', {
  ...base,
  role: text().notNull(),
  name: text().notNull(),
  line: text().notNull(),
  ...image,
  ...sortable,
  visible: flag(true),
  ...softDelete,
});

export const faqs = sqliteTable('faqs', {
  ...base,
  question: text().notNull(),
  answer: text().notNull(),
  ...sortable,
  visible: flag(true),
  ...softDelete,
});

export const travelTabs = sqliteTable(
  'travel_tabs',
  {
    ...base,
    key: text({ enum: travelTabKeys }).notNull(),
    label: text().notNull(),
    tip: text().notNull(),
    ...sortable,
  },
  (t) => [uniqueIndex('travel_tabs_key_unique').on(t.key)],
);

export const travelItems = sqliteTable('travel_items', {
  ...base,
  tabKey: text({ enum: travelTabKeys }).notNull(),
  /** Matches a sign-up "coming from" option, so the guest's own route can be highlighted. */
  cityKey: text(),
  icon: text().notNull(),
  title: text().notNull(),
  meta: text().notNull(),
  text: text().notNull(),
  ...sortable,
  visible: flag(true),
  ...softDelete,
});

export const colours = sqliteTable('colours', {
  ...base,
  role: text().notNull(),
  name: text().notNull(),
  hexes: text({ mode: 'json' }).$type<string[]>().notNull(),
  ...sortable,
  visible: flag(true),
  ...softDelete,
});

export const loveNotes = sqliteTable('love_notes', {
  ...base,
  text: text().notNull(),
  ...sortable,
  visible: flag(true),
  ...softDelete,
});

export const quizQuestions = sqliteTable('quiz_questions', {
  ...base,
  question: text().notNull(),
  options: text({ mode: 'json' }).$type<string[]>().notNull(),
  correctIndex: integer().notNull(),
  feedback: text().notNull(),
  visible: integer('active', { mode: 'boolean' }).notNull().default(true),
  ...sortable,
  ...softDelete,
});

export const likelyQuestions = sqliteTable('likely_questions', {
  ...base,
  question: text().notNull(),
  visible: integer('active', { mode: 'boolean' }).notNull().default(true),
  ...sortable,
  ...softDelete,
});

export const predictions = sqliteTable('predictions', {
  ...base,
  question: text().notNull(),
  options: text({ mode: 'json' }).$type<string[]>().notNull(),
  answerIndex: integer(),
  revealed: flag(false),
  ...sortable,
  ...softDelete,
});

export const asoPackages = sqliteTable('aso_packages', {
  ...base,
  name: text().notNull(),
  description: text().notNull(),
  priceKobo: integer().notNull(),
  swatches: text({ mode: 'json' }).$type<string[]>().notNull(),
  yardsPerUnit: integer(),
  stockLimit: integer(),
  active: flag(true),
  ...sortable,
  ...softDelete,
});

export const puzzleImages = sqliteTable(
  'puzzle_images',
  { ...base, slot: integer().notNull(), ...image },
  (t) => [uniqueIndex('puzzle_images_slot_unique').on(t.slot)],
);
