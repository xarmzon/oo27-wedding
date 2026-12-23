import { env } from 'cloudflare:workers';
import { publicApi, type RefusalBody, refusals } from '@oo27/core/public-api';
import { createDb } from '@oo27/db';
import { getLive } from './services/live.ts';

export async function liveResponse(): Promise<Response> {
  try {
    const live = publicApi.live.output.parse(await getLive(createDb(env.DB)));
    return Response.json(live, { headers: { 'Cache-Control': 'public, max-age=30' } });
  } catch (error) {
    console.error('Live data failed', error);
    const body: RefusalBody = { error: 'failed' };
    return Response.json(body, {
      status: refusals.failed.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
