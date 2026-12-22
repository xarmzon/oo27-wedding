import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ComingSoon } from '@/features/admin/coming-soon.tsx';

export const Route = createFileRoute('/admin/moderation')({
  head: adminHead('Moderation'),
  component: () => <ComingSoon>You’ll approve wishes, songs and photos here.</ComingSoon>,
});
