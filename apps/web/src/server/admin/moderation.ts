import { env } from 'cloudflare:workers';
import {
  bannedTermSchema,
  gameSchema,
  mergeSongsSchema,
  moderationModesSchema,
  reviewSearchSchema,
  setReviewStatusSchema,
  setScoreHiddenSchema,
  updateSongSchema,
} from '@oo27/core/moderation';
import { createDb } from '@oo27/db';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/moderation.ts';

export const listWishes = createServerFn()
  .middleware([requireAdmin])
  .validator(reviewSearchSchema)
  .handler(({ data }) => service.listWishes(createDb(env.DB), data));

export const listSongs = createServerFn()
  .middleware([requireAdmin])
  .validator(reviewSearchSchema)
  .handler(({ data }) => service.listSongs(createDb(env.DB), data));

export const countReviews = createServerFn()
  .middleware([requireAdmin])
  .handler(() => service.countReviews(createDb(env.DB)));

export const setReviewStatus = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(setReviewStatusSchema)
  .handler(({ data, context }) =>
    service.setReviewStatus(createDb(env.DB), context.adminEmail, data),
  );

export const updateSong = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(updateSongSchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.updateSong(db, context.adminEmail, data.id, data.form))) throw notFound();
  });

export const mergeSongs = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(mergeSongsSchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.mergeSongs(db, context.adminEmail, data.keep, data.ids))) throw notFound();
  });

export const listScores = createServerFn()
  .middleware([requireAdmin])
  .validator(gameSchema)
  .handler(({ data }) => service.listScores(createDb(env.DB), data));

export const setScoreHidden = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(setScoreHiddenSchema)
  .handler(({ data, context }) =>
    service.setScoreHidden(createDb(env.DB), context.adminEmail, data.id, data.hidden),
  );

export const getRules = createServerFn()
  .middleware([requireAdmin])
  .handler(() => service.getRules(createDb(env.DB)));

export const setModes = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(moderationModesSchema)
  .handler(({ data, context }) => service.setModes(createDb(env.DB), context.adminEmail, data));

export const addBannedTerm = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(bannedTermSchema)
  .handler(({ data, context }) =>
    service.addBannedTerm(createDb(env.DB), context.adminEmail, data),
  );

export const removeBannedTerm = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(z.ulid())
  .handler(({ data, context }) =>
    service.removeBannedTerm(createDb(env.DB), context.adminEmail, data),
  );
