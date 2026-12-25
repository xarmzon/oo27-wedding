import type { ListKind } from '@oo27/core/content';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import {
  listContent,
  removeItem,
  reorderItems,
  restoreItem,
  saveItem,
  saveMemory,
  savePhoto,
  saveQuote,
  saveTab,
  setVisible,
  showSquad,
} from '@/server/admin/content.ts';

export type Content = Awaited<ReturnType<typeof listContent>>;
export type Item<Kind extends ListKind | 'memories' | 'travelTabs'> = Content[Kind][number];

const contentKey = ['content'] as const;

export const contentOptions = () =>
  queryOptions({
    queryKey: contentKey,
    queryFn: () => listContent(),
    retry: (failures, error) => !isRefused(error) && failures < 2,
    throwOnError: true,
  });

const failed = () => toast.error('That didn’t save. Check your connection and try again.');

export function useSave<Data>(mutationFn: (data: Data) => Promise<unknown>, saved: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => toast.success(saved),
    onError: failed,
    onSettled: () => queryClient.invalidateQueries({ queryKey: contentKey }),
  });
}

type SaveData = Parameters<typeof saveItem>[0]['data'];

export const useSaveItem = () => useSave((data: SaveData) => saveItem({ data }), 'Saved');
export const useSaveMemory = () =>
  useSave((data: Parameters<typeof saveMemory>[0]['data']) => saveMemory({ data }), 'Memory saved');
export const useSavePhoto = () =>
  useSave((data: Parameters<typeof savePhoto>[0]['data']) => savePhoto({ data }), 'Photo saved');
export const useSaveTab = () =>
  useSave((data: Parameters<typeof saveTab>[0]['data']) => saveTab({ data }), 'Tab saved');
export const useSaveQuote = () =>
  useSave((quote: string) => saveQuote({ data: { quote } }), 'Quote saved');

export function useShowSquad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (visible: boolean) => showSquad({ data: { visible } }),
    onMutate: async (visible) => {
      await queryClient.cancelQueries({ queryKey: contentKey });
      queryClient.setQueryData<Content>(
        contentKey,
        (content) => content && { ...content, squadVisible: visible },
      );
    },
    onError: failed,
    onSettled: () => queryClient.invalidateQueries({ queryKey: contentKey }),
  });
}

export function useItemMutations(kind: ListKind) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: contentKey });
  const restore = useSave((id: string) => restoreItem({ data: { kind, id } }), 'Brought back');

  /** Shows the change before the server answers. The refresh afterwards corrects it if it failed. */
  const showNow = async (change: (rows: { id: string }[]) => { id: string }[]) => {
    await queryClient.cancelQueries({ queryKey: contentKey });
    queryClient.setQueryData<Content>(
      contentKey,
      (content) => content && { ...content, [kind]: change(content[kind]) },
    );
  };

  return {
    reorder: useMutation({
      mutationFn: (ids: string[]) => reorderItems({ data: { kind, ids } }),
      onMutate: (ids) =>
        showNow((rows) => rows.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))),
      onError: failed,
      onSettled: refresh,
    }),
    setVisible: useMutation({
      mutationFn: (data: Parameters<typeof setVisible>[0]['data']) => setVisible({ data }),
      onMutate: ({ id, visible }) =>
        showNow((rows) => rows.map((row) => (row.id === id ? { ...row, visible } : row))),
      onError: failed,
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: ({ id }: { id: string; name: string }) => removeItem({ data: { kind, id } }),
      onMutate: ({ id }) => showNow((rows) => rows.filter((row) => row.id !== id)),
      onSuccess: (_, { id, name }) =>
        toast.success(`${name} deleted`, {
          duration: 10_000,
          action: { label: 'Undo', onClick: () => restore.mutate(id) },
        }),
      onError: failed,
      onSettled: refresh,
    }),
  };
}
