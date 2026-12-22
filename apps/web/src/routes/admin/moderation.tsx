import type { ModerationSearch } from '@oo27/core/moderation';
import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { ModerationPage } from '@/features/moderation/moderation-page.tsx';

export const Route = createFileRoute('/admin/moderation')({
  head: adminHead('Moderation'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<ModerationSearch>) => search,
  component: ModerationPage,
});
