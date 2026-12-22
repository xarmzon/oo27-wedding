import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import handler from '@tanstack/react-start/server-entry';
import { cleanStorage } from './server/services/clean-storage.ts';

export default {
  fetch: handler.fetch,
  async scheduled() {
    console.log('Storage cleaned', await cleanStorage(createDb(env.DB), env.MEDIA));
  },
};
