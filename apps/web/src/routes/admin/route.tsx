import adminCss from '@oo27/ui/admin.css?url';
import { createFileRoute } from '@tanstack/react-router';
import { AdminError } from '@/features/admin/admin-error.tsx';
import { AdminShell } from '@/features/admin/shell/admin-shell.tsx';

// The whole admin tree renders in the browser and never reaches prerendered HTML.
export const Route = createFileRoute('/admin')({
  ssr: false,
  head: () => ({
    meta: [{ title: 'Admin · O & O' }, { name: 'robots', content: 'noindex, nofollow' }],
    links: [{ rel: 'stylesheet', href: adminCss }],
  }),
  beforeLoad: async ({ context }) => {
    // This runs on every move between admin pages, so remember the answer for a while. It only
    // decides what to show: the server checks each request for data itself.
    const admin = await context.queryClient.query({
      queryKey: ['admin', 'session'],
      queryFn: async () => {
        // Route options ship with every page. Importing here keeps admin code out of the public site.
        const { getAdminSession } = await import('@/server/admin/session.ts');
        return getAdminSession();
      },
      staleTime: 5 * 60_000,
    });
    return { admin };
  },
  component: AdminLayout,
  errorComponent: AdminError,
});

function AdminLayout() {
  const { admin } = Route.useRouteContext();
  return <AdminShell email={admin.email} />;
}
