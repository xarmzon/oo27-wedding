import type { signupSearchSchema } from '@oo27/core/signups';
import { createFileRoute } from '@tanstack/react-router';
import type { z } from 'zod';
import { adminHead } from '@/features/admin/admin-head.ts';
import { GuestsPage } from '@/features/guests/guests-page.tsx';

export const Route = createFileRoute('/admin/guests')({
  head: adminHead('Guests'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<z.output<typeof signupSearchSchema>>) => search,
  component: GuestsPage,
});
