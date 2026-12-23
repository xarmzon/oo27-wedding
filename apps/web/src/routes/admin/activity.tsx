import type { activitySearchSchema } from '@oo27/core/activity';
import { createFileRoute } from '@tanstack/react-router';
import type { z } from 'zod';
import { ActivityPage } from '@/features/activity/activity-page.tsx';
import { adminHead } from '@/features/admin/admin-head.ts';

export const Route = createFileRoute('/admin/activity')({
  head: adminHead('Activity'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<z.output<typeof activitySearchSchema>>) => search,
  component: ActivityPage,
});
