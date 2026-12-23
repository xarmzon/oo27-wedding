import type { QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * Loads lists again after a save. A list still loading for the first time was read before the save,
 * and invalidating alone would keep that old answer.
 */
export async function refreshQueries(queryClient: QueryClient, queryKey: QueryKey) {
  await queryClient.cancelQueries({ queryKey });
  await queryClient.invalidateQueries({ queryKey });
}
