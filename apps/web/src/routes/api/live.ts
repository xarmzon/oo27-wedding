import { createFileRoute } from '@tanstack/react-router';
import { liveResponse } from '@/server/live.ts';

export const Route = createFileRoute('/api/live')({
  server: { handlers: { GET: () => liveResponse() } },
});
