import { createFileRoute, Outlet } from '@tanstack/react-router';
import { AdminError } from '@/features/admin/admin-error.tsx';

// The whole admin tree renders in the browser and never reaches prerendered HTML.
export const Route = createFileRoute('/admin')({
  ssr: false,
  head: () => ({
    meta: [{ title: 'Admin · O & O' }, { name: 'robots', content: 'noindex, nofollow' }],
  }),
  beforeLoad: async () => {
    // Route options ship with every page. Importing here keeps admin code out of the public site.
    const { getAdminSession } = await import('@/server/admin/session.ts');
    return { admin: await getAdminSession() };
  },
  component: Outlet,
  errorComponent: AdminError,
});
