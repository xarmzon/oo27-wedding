import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import { createFileRoute } from '@tanstack/react-router';
import { publicRead } from '@/server/public-read.ts';
import { getLikely } from '@/server/services/votes.ts';

export const Route = createFileRoute('/api/likely/')({
  server: {
    handlers: {
      GET: ({ request }) => publicRead('likely', request, () => getLikely(createDb(env.DB))),
    },
  },
});
