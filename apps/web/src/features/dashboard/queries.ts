import { queryOptions } from '@tanstack/react-query';
import { isRefused } from '@/features/admin/is-refused.ts';
import { getDashboard } from '@/server/admin/dashboard.ts';

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

export const dashboardOptions = () =>
  queryOptions({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => getDashboard(),
    // Guests can change any of it at any time, so always look again.
    staleTime: 0,
    retry: (failures, error) => !isRefused(error) && failures < 2,
    throwOnError: (_, query) => query.state.data === undefined,
  });
