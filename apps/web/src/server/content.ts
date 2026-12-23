import { env } from 'cloudflare:workers';
import { built } from 'virtual:site-content';
import { createDb, type Db } from '@oo27/db';
import { lastPublishAt } from './services/publish.ts';
import { buildSnapshot, type Snapshot } from './services/snapshot.ts';

/** What the public pages show. Locally that is always the newest content, with no build needed. */
export const siteContent = async (): Promise<Snapshot> => built ?? buildSnapshot(createDb(env.DB));

/** When the content on the live pages was read from the database. */
export const liveContentAt = async (db: Db): Promise<string | null> =>
  built ? built.takenAt : lastPublishAt(db);
