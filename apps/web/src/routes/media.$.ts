import { createFileRoute } from '@tanstack/react-router';
import { serveMedia } from '@/server/media.ts';

export const Route = createFileRoute('/media/$')({
  server: {
    handlers: {
      GET: ({ request, params }) => serveMedia(request, params._splat ?? ''),
    },
  },
});
