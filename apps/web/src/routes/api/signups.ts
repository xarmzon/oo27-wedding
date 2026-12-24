import { createFileRoute } from '@tanstack/react-router';
import { guard } from '@/server/guard.ts';
import { publicWrite } from '@/server/public-write.ts';
import { join } from '@/server/services/join.ts';

export const Route = createFileRoute('/api/signups')({
  server: { handlers: { POST: ({ request }) => publicWrite('join', request, guard(), join) } },
});
