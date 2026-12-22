import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ComingSoon } from '@/features/admin/coming-soon.tsx';

export const Route = createFileRoute('/admin/publish')({
  head: adminHead('Publish'),
  component: () => <ComingSoon>You’ll send your changes to the live site from here.</ComingSoon>,
});
