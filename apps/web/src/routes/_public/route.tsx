import { createFileRoute, Outlet } from '@tanstack/react-router';
import { AdminLink } from '@/features/admin/admin-link.tsx';

export const Route = createFileRoute('/_public')({ component: PublicLayout });

function PublicLayout() {
  return (
    <>
      <Outlet />
      <AdminLink />
    </>
  );
}
