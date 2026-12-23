import { createFileRoute } from '@tanstack/react-router';
import { calendarResponse } from '@/server/calendar.ts';

export const Route = createFileRoute('/save-the-date.ics')({
  server: { handlers: { GET: () => calendarResponse() } },
});
