import { env } from 'cloudflare:workers';
import { createFileRoute } from '@tanstack/react-router';
import { guard } from '@/server/guard.ts';
import { publicWrite } from '@/server/public-write.ts';
import { votePrediction } from '@/server/services/votes.ts';

export const Route = createFileRoute('/api/predictions/votes')({
  server: {
    handlers: {
      POST: ({ request }) =>
        publicWrite('votePrediction', request, guard(env.RL_VOTES), votePrediction),
    },
  },
});
