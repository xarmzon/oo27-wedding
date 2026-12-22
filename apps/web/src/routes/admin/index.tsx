import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { DashboardPage } from '@/features/admin/dashboard-page.tsx';

export const Route = createFileRoute('/admin/')({
  head: adminHead('Dashboard'),
  component: DashboardPage,
});
