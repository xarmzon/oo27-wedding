import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import { createFileRoute } from '@tanstack/react-router';
import { publicRead } from '@/server/public-read.ts';
import { getLive } from '@/server/services/live.ts';

export const Route = createFileRoute('/api/live')({
  server: {
    handlers: {
      GET: ({ request }) =>
        publicRead('live', request, () => getLive(createDb(env.DB)), 'public, max-age=30'),
    },
  },
});
