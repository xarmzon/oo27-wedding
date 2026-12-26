import { env } from 'cloudflare:workers';
import { createDb } from '@oo27/db';
import { createFileRoute } from '@tanstack/react-router';
import { guard } from '@/server/guard.ts';
import { publicRead } from '@/server/public-read.ts';
import { publicWrite } from '@/server/public-write.ts';
import { getScores, sendScore } from '@/server/services/scores.ts';

export const Route = createFileRoute('/api/scores')({
  server: {
    handlers: {
      GET: ({ request }) =>
        publicRead('scores', request, ({ game }) => getScores(createDb(env.DB), game)),
      POST: ({ request }) => publicWrite('sendScore', request, guard(), sendScore),
    },
  },
});
