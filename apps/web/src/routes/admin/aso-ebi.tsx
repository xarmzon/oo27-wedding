import type { AsoSearch } from '@oo27/core/aso-ebi';
import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { AsoEbiPage } from '@/features/aso-ebi/aso-ebi-page.tsx';

export const Route = createFileRoute('/admin/aso-ebi')({
  head: adminHead('Aso-ebi'),
  // This file ships with the public site, so the page itself runs the zod check.
  validateSearch: (search: Partial<AsoSearch>) => search,
  component: AsoEbiPage,
});
