import type { PublicOutput } from '@oo27/core/public-api';
import { queryOptions, useQuery } from '@tanstack/react-query';

const liveQuery = queryOptions({
  queryKey: ['live'],
  queryFn: async ({ signal }): Promise<PublicOutput<'live'>> => {
    const response = await fetch('/api/live', { signal });
    if (!response.ok) throw new Error(`Live data answered ${response.status}`);
    return response.json();
  },
  staleTime: 60_000,
});

/** Undefined until it arrives, and if it can’t. The page must make sense without it. */
export const useLive = () => useQuery(liveQuery).data;
