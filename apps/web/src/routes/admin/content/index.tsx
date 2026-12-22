import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ContentPage } from '@/features/content/content-page.tsx';

export const Route = createFileRoute('/admin/content/')({
  head: adminHead('Content'),
  component: ContentPage,
});
