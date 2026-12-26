import { env } from 'cloudflare:workers';
import { createFileRoute } from '@tanstack/react-router';
import { guard } from '@/server/guard.ts';
import { publicWrite } from '@/server/public-write.ts';
import { voteLikely } from '@/server/services/votes.ts';

export const Route = createFileRoute('/api/likely/votes')({
  server: {
    handlers: {
      POST: ({ request }) => publicWrite('voteLikely', request, guard(env.RL_VOTES), voteLikely),
    },
  },
});
