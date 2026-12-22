import type { TravelSearch } from '@oo27/core/content';
import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { BlockPage } from '@/features/content/block-page.tsx';

export const Route = createFileRoute('/admin/content/$block')({
  head: adminHead('Content'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<TravelSearch>) => search,
  component: BlockPage,
});
