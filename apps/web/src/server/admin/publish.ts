import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireAdmin } from '../auth/require-admin.ts';
import { liveContentAt } from '../content.ts';
import * as service from '../services/publish.ts';

const hookAnswer = z.object({ result: z.object({ build_uuid: z.string() }) });

function deployHook() {
  return (env as Cloudflare.Env & { DEPLOY_HOOK_URL?: string }).DEPLOY_HOOK_URL;
}

async function startBuild(): Promise<string | null> {
  // Locally the site already shows the newest content, so there is nothing to build.
  if (import.meta.env.DEV) return null;
  const hook = deployHook();
  if (!hook) throw new Error('DEPLOY_HOOK_URL is not set');
  const response = await fetch(hook, { method: 'POST', signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`The deploy hook answered ${response.status}`);
  return hookAnswer.safeParse(await response.json()).data?.result.build_uuid ?? null;
}

export const getPublishStatus = createServerFn()
  .middleware([requireAdmin])
  .handler(async () => {
    const db = createDb(env.DB);
    return {
      ...(await service.getPublishStatus(db, await liveContentAt(db))),
      isConnected: import.meta.env.DEV || Boolean(deployHook()),
    };
  });

export const publish = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .handler(async ({ context }) => {
    const db = createDb(env.DB);
    return service.publish(db, context.adminEmail, await liveContentAt(db), startBuild);
  });
