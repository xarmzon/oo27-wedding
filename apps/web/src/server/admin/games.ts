import { env } from 'cloudflare:workers';
import { perGameSchema, resetVotesSchema, revealSchema, setAnswerSchema } from '@oo27/core/games';
import { createDb } from '@oo27/db';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as content from '../services/content.ts';
import * as service from '../services/games.ts';

const refused = () => new Error('That change isn’t allowed now');

export const listVotes = createServerFn()
  .middleware([requireAdmin])
  .handler(() => service.listVotes(createDb(env.DB)));

export const savePerGame = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(perGameSchema)
  .handler(async ({ data, context }) => {
    if (!(await content.savePerGame(createDb(env.DB), context.adminEmail, data.perGame)))
      throw refused();
  });

export const resetVotes = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(resetVotesSchema)
  .handler(({ data, context }) =>
    service.resetVotes(createDb(env.DB), context.adminEmail, data.id),
  );

export const setAnswer = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(setAnswerSchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.setAnswer(db, context.adminEmail, data.id, data.answerIndex)))
      throw refused();
  });

export const setRevealed = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(revealSchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.setRevealed(db, context.adminEmail, data.id, data.revealed)))
      throw refused();
  });
