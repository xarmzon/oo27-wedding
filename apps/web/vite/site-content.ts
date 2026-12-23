import type { Plugin } from 'vite';
import type { Snapshot } from '../src/server/services/snapshot.ts';

const MODULE = 'virtual:site-content';
const RESOLVED = `\0${MODULE}`;
const TRIES = 3;

type Env = { BUILD_TOKEN?: string; SITE_URL?: string };

/** The approved design's content, read through the real tables so it has the same shape. */
export async function seedContent(): Promise<Snapshot> {
  const [{ createTestDb }, { buildSeed }, { buildSnapshot }] = await Promise.all([
    import('../src/server/services/test-db.ts'),
    import('@oo27/db/seed'),
    import('../src/server/services/snapshot.ts'),
  ]);
  const { db, database, close } = await createTestDb();
  try {
    await database.batch(buildSeed({ samples: false }).map((sql) => database.prepare(sql)));
    return { ...(await buildSnapshot(db)), takenAt: null };
  } finally {
    await close();
  }
}

/** Fails rather than guess: the live site then stays as it is, instead of losing the edits. */
export async function pullContent(url: string, token: string, wait = 3000): Promise<Snapshot> {
  let problem = '';
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    try {
      const response = await fetch(new URL('/api/content/snapshot', url), {
        headers: { 'x-build-token': token },
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) return (await response.json()) as Snapshot;
      problem = `it answered ${response.status}`;
      if (response.status === 401) break;
    } catch (error) {
      problem = String(error);
    }
    if (attempt < TRIES) await new Promise((resolve) => setTimeout(resolve, wait));
  }
  throw new Error(`Could not read the content from ${url}: ${problem}`);
}

/** With a token, the couple's content from the live site. Without one, the approved design's. */
export async function readContent(env: Env, siteUrl: string): Promise<Snapshot> {
  const seed = await seedContent();
  if (!env.BUILD_TOKEN) return seed;
  // The live site may be older than this code. Parts it doesn't know yet come from the design.
  return { ...seed, ...(await pullContent(env.SITE_URL || siteUrl, env.BUILD_TOKEN)) };
}

/** Puts the content inside the server build, so pages are made from it and Publish can date it. */
export function siteContent(): Plugin {
  let isBuild = false;
  let content: Promise<Snapshot> | undefined;
  return {
    name: 'oo27:site-content',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    resolveId: (id) => (id === MODULE ? RESOLVED : null),
    async load(id) {
      if (id !== RESOLVED) return null;
      if (this.environment.name === 'client') {
        this.error('The site content holds locked memories, so it must never reach the browser.');
      }
      if (!isBuild) return 'export const built = null';
      const { siteUrl } = await import('@oo27/core/site');
      content ??= readContent(process.env, siteUrl);
      const { takenAt } = await content;
      this.info(takenAt ? `Content from ${takenAt}` : 'Content from the approved design');
      return `export const built = JSON.parse(${JSON.stringify(JSON.stringify(await content))})`;
    },
  };
}
