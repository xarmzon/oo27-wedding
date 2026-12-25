import type { MoneySearch } from '@oo27/core/expenses';
import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { MoneyPage } from '@/features/money/money-page.tsx';

export const Route = createFileRoute('/admin/money')({
  head: adminHead('Money'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<MoneySearch>) => search,
  component: MoneyPage,
});
