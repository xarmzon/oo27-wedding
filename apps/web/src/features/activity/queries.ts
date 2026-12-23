import type { ActivitySearch } from '@oo27/core/activity';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { isRefused } from '@/features/admin/is-refused.ts';
import { listActivity } from '@/server/admin/activity.ts';

export type Entry = Awaited<ReturnType<typeof listActivity>>['rows'][number];

const activityKeys = {
  list: (search: ActivitySearch) => ['admin', 'activity', search] as const,
};

export const activityOptions = (search: ActivitySearch) =>
  queryOptions({
    queryKey: activityKeys.list(search),
    queryFn: () => listActivity({ data: search }),
    placeholderData: keepPreviousData,
    // Every save anywhere in the admin adds a line, so always look again.
    staleTime: 0,
    retry: (failures, error) => !isRefused(error) && failures < 2,
    throwOnError: (_, query) => query.state.data === undefined,
  });
