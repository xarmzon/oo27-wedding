import type { GamesSearch } from '@oo27/core/games';
import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { GamesPage } from '@/features/games/games-page.tsx';

export const Route = createFileRoute('/admin/games')({
  head: adminHead('Games'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<GamesSearch>) => search,
  component: GamesPage,
});
