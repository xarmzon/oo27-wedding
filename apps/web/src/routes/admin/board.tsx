import type { BoardSearch } from '@oo27/core/board';
import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { BoardPage } from '@/features/board/board-page.tsx';

export const Route = createFileRoute('/admin/board')({
  head: adminHead('Board'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<BoardSearch>) => search,
  component: BoardPage,
});
