import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ComingSoon } from '@/features/admin/coming-soon.tsx';

export const Route = createFileRoute('/admin/activity')({
  head: adminHead('Activity'),
  component: () => <ComingSoon>You’ll see who changed what, and when, here.</ComingSoon>,
});
