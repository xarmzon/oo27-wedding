import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ComingSoon } from '@/features/admin/coming-soon.tsx';

export const Route = createFileRoute('/admin/guests')({
  head: adminHead('Guests'),
  component: () => (
    <ComingSoon>You’ll see who’s coming here, and message them on WhatsApp.</ComingSoon>
  ),
});
