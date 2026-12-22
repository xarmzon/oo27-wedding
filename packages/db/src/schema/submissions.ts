import {
  games,
  moderationStatuses,
  orderStatuses,
  scoreDirections,
  signupStatuses,
} from '@oo27/core/enums';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { base, flag, sample, softDelete } from './columns.ts';
import { asoPackages, likelyQuestions, predictions } from './content.ts';

/** Sent in by guests. Never part of the content snapshot. */

export const signups = sqliteTable(
  'signups',
  {
    ...base,
    name: text().notNull(),
    phoneE164: text('phone_e164'),
    partySize: integer().notNull(),
    fromCity: text().notNull(),
    whatsappOptIn: flag(false),
    status: text({ enum: signupStatuses }).notNull().default('interested'),
    adminNote: text(),
    ipHash: text(),
    ...sample,
    ...softDelete,
  },
  (t) => [
    index('signups_phone_idx').on(t.phoneE164),
    index('signups_created_idx').on(t.createdAt),
    index('signups_city_idx').on(t.fromCity),
  ],
);

export const asoOrders = sqliteTable(
  'aso_orders',
  {
    ...base,
    signupId: text().references(() => signups.id, { onDelete: 'set null' }),
    name: text().notNull(),
    phoneE164: text('phone_e164').notNull(),
    packageId: text()
      .notNull()
      .references(() => asoPackages.id),
    qty: integer().notNull(),
    /** Copied when the order is made, so a later price change doesn't alter it. */
    unitPriceKobo: integer().notNull(),
    totalKobo: integer().notNull(),
    status: text({ enum: orderStatuses }).notNull().default('reserved'),
    amountPaidKobo: integer().notNull().default(0),
    paymentRef: text(),
    paidAt: text(),
    adminNote: text(),
    ipHash: text(),
    ...sample,
    ...softDelete,
  },
  (t) => [
    index('aso_orders_status_idx').on(t.status),
    index('aso_orders_package_idx').on(t.packageId),
  ],
);

export const wishes = sqliteTable(
  'wishes',
  {
    ...base,
    name: text().notNull(),
    message: text().notNull(),
    status: text({ enum: moderationStatuses }).notNull().default('pending'),
    flagged: flag(false),
    ipHash: text(),
    ...sample,
    ...softDelete,
  },
  (t) => [index('wishes_status_created_idx').on(t.status, t.createdAt)],
);

export const songs = sqliteTable(
  'songs',
  {
    ...base,
    title: text().notNull(),
    artist: text().notNull(),
    suggestedBy: text(),
    status: text({ enum: moderationStatuses }).notNull().default('pending'),
    flagged: flag(false),
    /** The number of rows in song_votes, kept here so the list can sort by it. */
    votes: integer().notNull().default(0),
    ipHash: text(),
    ...sample,
    ...softDelete,
  },
  (t) => [index('songs_status_votes_idx').on(t.status, t.votes)],
);

export const songVotes = sqliteTable(
  'song_votes',
  {
    ...base,
    songId: text()
      .notNull()
      .references(() => songs.id, { onDelete: 'cascade' }),
    voterHash: text().notNull(),
    ...sample,
  },
  (t) => [uniqueIndex('song_votes_voter_unique').on(t.songId, t.voterHash)],
);

export const likelyVotes = sqliteTable(
  'likely_votes',
  {
    ...base,
    questionId: text()
      .notNull()
      .references(() => likelyQuestions.id, { onDelete: 'cascade' }),
    /** 0 is Sayo, 1 is Kayode. */
    choice: integer().notNull(),
    voterHash: text().notNull(),
    ...sample,
  },
  (t) => [uniqueIndex('likely_votes_voter_unique').on(t.questionId, t.voterHash)],
);

export const predictionVotes = sqliteTable(
  'prediction_votes',
  {
    ...base,
    predictionId: text()
      .notNull()
      .references(() => predictions.id, { onDelete: 'cascade' }),
    optionIndex: integer().notNull(),
    voterHash: text().notNull(),
    ...sample,
  },
  (t) => [uniqueIndex('prediction_votes_voter_unique').on(t.predictionId, t.voterHash)],
);

export const scores = sqliteTable(
  'scores',
  {
    ...base,
    game: text({ enum: games }).notNull(),
    nickname: text().notNull(),
    value: integer().notNull(),
    better: text({ enum: scoreDirections }).notNull(),
    voterHash: text().notNull(),
    hidden: flag(false),
    ...sample,
  },
  (t) => [index('scores_game_value_idx').on(t.game, t.value)],
);

export const guestUploads = sqliteTable(
  'guest_uploads',
  {
    ...base,
    imageKey: text().notNull(),
    uploaderName: text(),
    status: text({ enum: moderationStatuses }).notNull().default('pending'),
    sizeBytes: integer().notNull(),
    contentType: text().notNull(),
    voterHash: text().notNull(),
    /** A photo hidden for 30 days is deleted for good (docs/STORAGE.md). */
    hiddenAt: text(),
    ...softDelete,
  },
  (t) => [
    index('guest_uploads_status_idx').on(t.status),
    index('guest_uploads_voter_idx').on(t.voterHash),
  ],
);
