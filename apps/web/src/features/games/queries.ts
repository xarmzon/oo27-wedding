import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import {
  listVotes,
  resetVotes,
  savePerGame,
  setAnswer,
  setRevealed,
} from '@/server/admin/games.ts';
import { useSave } from '../content/queries.ts';

const votesKey = ['games', 'votes'] as const;

export const votesOptions = () =>
  queryOptions({
    queryKey: votesKey,
    queryFn: () => listVotes(),
    refetchInterval: 30_000,
    retry: (failures, error) => !isRefused(error) && failures < 2,
    throwOnError: true,
  });

export function useResetVotes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => resetVotes({ data: { id } }),
    onSuccess: () => toast.success('Votes reset'),
    onError: () => toast.error('That didn’t work. Check your connection and try again.'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: votesKey }),
  });
}

export const useSavePerGame = () =>
  useSave((perGame: number) => savePerGame({ data: { perGame } }), 'Saved');
export const useSetAnswer = () =>
  useSave((data: Parameters<typeof setAnswer>[0]['data']) => setAnswer({ data }), 'Answer saved');
export const useSetRevealed = () =>
  useSave((data: Parameters<typeof setRevealed>[0]['data']) => setRevealed({ data }), 'Saved');
