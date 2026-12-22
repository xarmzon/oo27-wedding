import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ComingSoon } from '@/features/admin/coming-soon.tsx';

export const Route = createFileRoute('/admin/settings')({
  head: adminHead('Settings'),
  component: () => <ComingSoon>You’ll set the date, venue, gifts and deadlines here.</ComingSoon>,
});
