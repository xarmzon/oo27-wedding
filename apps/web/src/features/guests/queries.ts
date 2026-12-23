import type { SignupStatus } from '@oo27/core/enums';
import type { SignupSearch } from '@oo27/core/signups';
import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { refreshQueries } from '@/lib/refresh.ts';
import {
  findDuplicates,
  listSignups,
  mergeSignups,
  removeSignups,
  restoreSignups,
  setSignupStatus,
  updateSignup,
} from '@/server/admin/signups.ts';

export type GuestList = Awaited<ReturnType<typeof listSignups>>;
export type Guest = GuestList['rows'][number];

export const guestKeys = {
  all: ['admin', 'guests'] as const,
  lists: () => [...guestKeys.all, 'list'] as const,
  list: (search: SignupSearch) => [...guestKeys.lists(), search] as const,
  duplicates: (id: string) => [...guestKeys.all, 'duplicates', id] as const,
};

const retry = (failures: number, error: Error) => !isRefused(error) && failures < 2;

export const guestListOptions = (search: SignupSearch) =>
  queryOptions({
    queryKey: guestKeys.list(search),
    queryFn: () => listSignups({ data: search }),
    placeholderData: keepPreviousData,
    retry,
    throwOnError: (_, query) => query.state.data === undefined,
  });

export const duplicatesOptions = (id: string) =>
  queryOptions({
    queryKey: guestKeys.duplicates(id),
    queryFn: () => findDuplicates({ data: id }),
    staleTime: 0,
    retry,
  });

const failed = () => toast.error('That didn’t save. Check your connection and try again.');

export function useGuestMutations() {
  const queryClient = useQueryClient();
  const refresh = () => refreshQueries(queryClient, guestKeys.all);

  const restore = useMutation({
    mutationFn: (ids: string[]) => restoreSignups({ data: ids }),
    onSuccess: () => toast.success('Brought back'),
    onError: failed,
    onSettled: refresh,
  });

  return {
    update: useMutation({
      mutationFn: (data: Parameters<typeof updateSignup>[0]['data']) => updateSignup({ data }),
      onSuccess: () => toast.success('Guest saved'),
      onError: failed,
      onSettled: refresh,
    }),

    setStatus: useMutation({
      mutationFn: (data: { ids: string[]; status: SignupStatus }) => setSignupStatus({ data }),
      onMutate: async ({ ids, status }) => {
        await queryClient.cancelQueries({ queryKey: guestKeys.lists() });
        queryClient.setQueriesData<GuestList>({ queryKey: guestKeys.lists() }, (list) =>
          list
            ? {
                ...list,
                rows: list.rows.map((guest) =>
                  ids.includes(guest.id) ? { ...guest, status } : guest,
                ),
              }
            : list,
        );
      },
      onSuccess: () => toast.success('Status changed'),
      onError: failed,
      onSettled: refresh,
    }),

    remove: useMutation({
      mutationFn: (ids: string[]) => removeSignups({ data: ids }),
      onSuccess: (_, ids) =>
        toast.success(ids.length === 1 ? 'Guest deleted' : `${ids.length} guests deleted`, {
          duration: 10_000,
          action: { label: 'Undo', onClick: () => restore.mutate(ids) },
        }),
      onError: failed,
      onSettled: refresh,
    }),

    merge: useMutation({
      mutationFn: (ids: string[]) => mergeSignups({ data: { ids } }),
      onSuccess: () => toast.success('Merged into one guest'),
      onError: failed,
      onSettled: refresh,
    }),
  };
}
