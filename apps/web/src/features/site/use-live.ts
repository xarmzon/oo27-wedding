import type { PublicOutput } from '@oo27/core/public-api';
import { type QueryClient, queryOptions, useQuery } from '@tanstack/react-query';

const liveQuery = queryOptions({
  queryKey: ['live'],
  queryFn: async ({ signal }): Promise<PublicOutput<'live'>> => {
    const response = await fetch('/api/live', { signal });
    if (!response.ok) throw new Error(`Live data answered ${response.status}`);
    return response.json();
  },
  staleTime: 60_000,
  // Offline, the service worker answers with the last one.
  networkMode: 'always',
});

/** Undefined until it arrives, and if it can’t. The page must make sense without it. */
export const useLive = () => useQuery(liveQuery).data;

/** Also asks again every minute from `opensAt`, until the stream is open. */
export const useStream = (opensAt: string) =>
  useQuery({
    ...liveQuery,
    refetchInterval: ({ state }) =>
      Date.now() >= Date.parse(opensAt) && !state.data?.liveStream.isOpen && 60_000,
  }).data?.liveStream;

/** Shows a guest's own sign-up in the count at once. */
export const setGoing = (queryClient: QueryClient, going: string | null) =>
  queryClient.setQueryData(liveQuery.queryKey, (live) => live && { ...live, going });

/** After a refusal, the page may be showing something that has just changed. */
export const refreshLive = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: liveQuery.queryKey });
