import { createFileRoute, Outlet } from '@tanstack/react-router';

// The whole admin tree renders in the browser and never reaches prerendered HTML.
export const Route = createFileRoute('/admin')({
  ssr: false,
  head: () => ({
    meta: [{ title: 'Admin · O & O' }, { name: 'robots', content: 'noindex, nofollow' }],
  }),
  component: Outlet,
});
