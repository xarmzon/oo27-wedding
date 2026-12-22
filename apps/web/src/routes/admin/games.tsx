import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ComingSoon } from '@/features/admin/coming-soon.tsx';

export const Route = createFileRoute('/admin/games')({
  head: adminHead('Games'),
  component: () => <ComingSoon>You’ll write the quiz and the other games here.</ComingSoon>,
});
