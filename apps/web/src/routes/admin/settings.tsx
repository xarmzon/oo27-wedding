import { createFileRoute } from '@tanstack/react-router';
import { adminHead } from '@/features/admin/admin-head.ts';
import { SettingsPage } from '@/features/settings/settings-page.tsx';

export const Route = createFileRoute('/admin/settings')({
  head: adminHead('Settings'),
  component: SettingsPage,
});
