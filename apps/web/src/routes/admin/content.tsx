import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ComingSoon } from '@/features/admin/coming-soon.tsx';

export const Route = createFileRoute('/admin/content')({
  head: adminHead('Content'),
  component: () => <ComingSoon>You’ll edit the words and photos on the site here.</ComingSoon>,
});
