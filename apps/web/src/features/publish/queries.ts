import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { getPublishStatus, publish } from '@/server/admin/publish.ts';

const publishKey = ['publish'] as const;

export type PublishStatus = Awaited<ReturnType<typeof getPublishStatus>>;

export const publishOptions = () =>
  queryOptions({
    queryKey: publishKey,
    queryFn: () => getPublishStatus(),
    refetchInterval: ({ state }) => (state.data?.state === 'building' ? 10_000 : false),
    retry: (failures, error) => !isRefused(error) && failures < 2,
  });

/** Any saved change in the admin may be one to publish, so count again after each. */
export function useCountAfterSaving() {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (event.type === 'updated' && event.action.type === 'success') {
          queryClient.invalidateQueries({ queryKey: publishKey });
        }
      }),
    [queryClient],
  );
}

const problems = {
  busy: 'A publish is already on its way. Try again when it’s live.',
  refused: 'Cloudflare didn’t start the publish. Try again in a minute.',
};

export const usePublish = () =>
  useMutation({
    mutationFn: () => publish(),
    onSuccess: (result) => {
      if (!result.ok) toast.error(problems[result.reason]);
    },
    onError: () => toast.error('That didn’t work. Check your connection and try again.'),
  });
