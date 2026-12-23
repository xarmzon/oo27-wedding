import type { Game, ModerationStatus } from '@oo27/core/enums';
import type { ModerationModes, ReviewKind, ReviewSearch } from '@oo27/core/moderation';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { refreshQueries } from '@/lib/refresh.ts';
import {
  addBannedTerm,
  countReviews,
  getRules,
  listScores,
  listSongs,
  listWishes,
  mergeSongs,
  removeBannedTerm,
  setModes,
  setReviewStatus,
  setScoreHidden,
  updateSong,
} from '@/server/admin/moderation.ts';

export type Wish = Awaited<ReturnType<typeof listWishes>>[number];
export type Song = Awaited<ReturnType<typeof listSongs>>[number];
export type Score = Awaited<ReturnType<typeof listScores>>[number];
export type Counts = Awaited<ReturnType<typeof countReviews>>;
type Rules = Awaited<ReturnType<typeof getRules>>;

const keys = {
  all: ['moderation'] as const,
  counts: () => [...keys.all, 'counts'] as const,
  kind: (kind: ReviewKind) => [...keys.all, kind] as const,
  list: (kind: ReviewKind, search: ReviewSearch) => [...keys.kind(kind), search] as const,
  scores: (game: Game) => [...keys.all, 'scores', game] as const,
  rules: () => [...keys.all, 'rules'] as const,
};

const loading = {
  retry: (failures: number, error: unknown) => !isRefused(error) && failures < 2,
  throwOnError: true,
};

export const wishesOptions = (search: ReviewSearch) =>
  queryOptions({
    queryKey: keys.list('wishes', search),
    queryFn: () => listWishes({ data: search }),
    ...loading,
  });

export const songsOptions = (search: ReviewSearch) =>
  queryOptions({
    queryKey: keys.list('songs', search),
    queryFn: () => listSongs({ data: search }),
    ...loading,
  });

export const countsOptions = () =>
  queryOptions({ queryKey: keys.counts(), queryFn: () => countReviews(), ...loading });

export const scoresOptions = (game: Game) =>
  queryOptions({
    queryKey: keys.scores(game),
    queryFn: () => listScores({ data: game }),
    ...loading,
  });

export const rulesOptions = () =>
  queryOptions({ queryKey: keys.rules(), queryFn: () => getRules(), ...loading });

const failed = () => toast.error('That didn’t save. Check your connection and try again.');

const undo = (onClick: () => void) => ({
  duration: 10_000,
  action: { label: 'Undo', onClick },
});

function useSave<Data>(mutationFn: (data: Data) => Promise<unknown>, saved?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      if (saved) toast.success(saved);
    },
    onError: failed,
    onSettled: () => refreshQueries(queryClient, keys.all),
  });
}

const nouns = { wishes: ['wish', 'wishes'], songs: ['song', 'songs'] } as const;
export const countOf = (kind: ReviewKind, count: number) =>
  `${count} ${nouns[kind][count === 1 ? 0 : 1]}`;

type StatusChange = { ids: string[]; from: ModerationStatus; status: ModerationStatus };

export function useSetStatus(kind: ReviewKind) {
  const queryClient = useQueryClient();
  const putBack = useSave(
    (data: { ids: string[]; status: ModerationStatus }) =>
      setReviewStatus({ data: { kind, ...data } }),
    'Put back',
  );
  return useMutation({
    mutationFn: ({ ids, status }: StatusChange) => setReviewStatus({ data: { kind, ids, status } }),
    onMutate: async ({ ids }) => {
      await queryClient.cancelQueries({ queryKey: keys.kind(kind) });
      queryClient.setQueriesData<{ id: string }[]>({ queryKey: keys.kind(kind) }, (list) =>
        list?.filter(({ id }) => !ids.includes(id)),
      );
    },
    onSuccess: (_, { ids, from, status }) =>
      toast.success(
        `${countOf(kind, ids.length)} ${status === 'approved' ? 'approved' : 'hidden'}`,
        undo(() => putBack.mutate({ ids, status: from })),
      ),
    onError: failed,
    onSettled: () => refreshQueries(queryClient, keys.all),
  });
}

export const useUpdateSong = () =>
  useSave((data: Parameters<typeof updateSong>[0]['data']) => updateSong({ data }), 'Song saved');

export const useMergeSongs = () =>
  useSave((data: Parameters<typeof mergeSongs>[0]['data']) => mergeSongs({ data }), 'Songs merged');

export function useHideScore(game: Game) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) =>
      setScoreHidden({ data: { id, hidden } }),
    onMutate: async ({ id, hidden }) => {
      await queryClient.cancelQueries({ queryKey: keys.scores(game) });
      queryClient.setQueryData<Score[]>(keys.scores(game), (list) =>
        list?.map((score) => (score.id === id ? { ...score, hidden } : score)),
      );
    },
    onError: failed,
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.scores(game) }),
  });
}

export function useRuleMutations() {
  const queryClient = useQueryClient();
  const add = useSave((term: string) => addBannedTerm({ data: term }));
  const refresh = () => refreshQueries(queryClient, keys.all);
  return {
    add,
    // The dialog closes at once, so the message belongs here and not in its own callback.
    ban: useMutation({
      mutationFn: (nickname: string) => addBannedTerm({ data: nickname }),
      onSuccess: (_, nickname) =>
        toast.success(`“${nickname}” is banned. You can allow it in Rules.`),
      onError: failed,
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: ({ id }: Rules['terms'][number]) => removeBannedTerm({ data: id }),
      onSuccess: (_, { term }) =>
        toast.success(
          `“${term}” is allowed again`,
          undo(() => add.mutate(term)),
        ),
      onError: failed,
      onSettled: () => queryClient.invalidateQueries({ queryKey: keys.rules() }),
    }),
    setModes: useMutation({
      mutationFn: (modes: ModerationModes) => setModes({ data: modes }),
      onMutate: async (modes) => {
        await queryClient.cancelQueries({ queryKey: keys.rules() });
        queryClient.setQueryData<Rules>(keys.rules(), (rules) => rules && { ...rules, modes });
      },
      onSuccess: () => toast.success('Setting saved'),
      onError: failed,
      onSettled: () => queryClient.invalidateQueries({ queryKey: keys.rules() }),
    }),
  };
}
