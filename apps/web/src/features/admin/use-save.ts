import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { refreshQueries } from '@/lib/refresh.ts';

export const saveFailed = () =>
  toast.error('That didn’t save. Check your connection and try again.');

export function useSave<Data, Result>(
  queryKey: QueryKey,
  mutationFn: (data: Data) => Promise<Result>,
  saved: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => toast.success(saved),
    onError: saveFailed,
    onSettled: () => refreshQueries(queryClient, queryKey),
  });
}

/** Deletes by ID, with Undo. */
export function useRemove(
  queryKey: QueryKey,
  remove: (id: string) => Promise<unknown>,
  restore: (id: string) => Promise<unknown>,
  noun: string,
) {
  const queryClient = useQueryClient();
  const undo = useSave(queryKey, restore, `${noun} brought back`);
  return useMutation({
    mutationFn: remove,
    onSuccess: (_, id) =>
      toast.success(`${noun} deleted`, {
        duration: 10_000,
        action: { label: 'Undo', onClick: () => undo.mutate(id) },
      }),
    onError: saveFailed,
    onSettled: () => refreshQueries(queryClient, queryKey),
  });
}
