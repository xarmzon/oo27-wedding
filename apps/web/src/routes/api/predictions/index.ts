import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import { createFileRoute } from '@tanstack/react-router';
import { publicRead } from '@/server/public-read.ts';
import { getPredictions } from '@/server/services/votes.ts';

export const Route = createFileRoute('/api/predictions/')({
  server: {
    handlers: {
      GET: ({ request }) =>
        publicRead('predictions', request, () => getPredictions(createDb(env.DB))),
    },
  },
});
