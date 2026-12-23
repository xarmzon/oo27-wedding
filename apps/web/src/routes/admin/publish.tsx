import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { PublishPage } from '@/features/publish/publish-page.tsx';

export const Route = createFileRoute('/admin/publish')({
  head: adminHead('Publish'),
  component: PublishPage,
});
