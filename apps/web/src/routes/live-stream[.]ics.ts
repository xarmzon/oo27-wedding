import { createFileRoute } from '@tanstack/react-router';
import { streamCalendar } from '@/server/calendar.ts';

export const Route = createFileRoute('/live-stream.ics')({
  server: { handlers: { GET: () => streamCalendar() } },
});
