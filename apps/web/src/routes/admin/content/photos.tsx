import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { PhotosPage } from '@/features/photos/photos-page.tsx';

export const Route = createFileRoute('/admin/content/photos')({
  head: adminHead('Photos'),
  component: PhotosPage,
});
