import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { CalculationsPage } from '@/features/calculations/calculations-page.tsx';

export const Route = createFileRoute('/admin/calculations')({
  head: adminHead('Calculations'),
  component: CalculationsPage,
});
