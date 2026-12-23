import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import { isBuildToken } from './build-token.ts';
import { buildSnapshot } from './services/snapshot.ts';

/** The build reads the newest content here. See vite/site-content.ts. */
export async function snapshotResponse(request: Request): Promise<Response> {
  const { BUILD_TOKEN } = env as Cloudflare.Env & { BUILD_TOKEN?: string };
  const headers = { 'Cache-Control': 'no-store' };
  if (!(await isBuildToken(request.headers.get('x-build-token'), BUILD_TOKEN))) {
    return Response.json({ error: 'Not allowed' }, { status: 401, headers });
  }
  return Response.json(await buildSnapshot(createDb(env.DB)), { headers });
}
