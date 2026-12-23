import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import handler from '@tanstack/react-start/server-entry';
import { liveContentAt } from './server/content.ts';
import { cleanStorage } from './server/services/clean-storage.ts';

export default {
  fetch: handler.fetch,
  async scheduled() {
    const db = createDb(env.DB);
    console.log('Storage cleaned', await cleanStorage(db, env.MEDIA, await liveContentAt(db)));
  },
};
