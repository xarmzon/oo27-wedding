import { createFileRoute } from '@tanstack/react-router';
import { snapshotResponse } from '@/server/snapshot-response.ts';

export const Route = createFileRoute('/api/content/snapshot')({
  server: { handlers: { GET: ({ request }) => snapshotResponse(request) } },
});
