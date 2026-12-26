import type { Task } from '@oo27/core/board';
import { statusLabels } from '@oo27/core/board';
import type { TaskStatus } from '@oo27/core/enums';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { planningKey } from '@/features/admin/planning-key.ts';
import { saveFailed, useRemove, useSave } from '@/features/admin/use-save.ts';
import { refreshQueries } from '@/lib/refresh.ts';
import {
  getBoard,
  moveTask,
  pinNote,
  removeNote,
  removeTask,
  restoreNote,
  restoreTask,
  saveNote,
  saveTask,
  tickStep,
} from '@/server/admin/board.ts';

export type Board = Awaited<ReturnType<typeof getBoard>>;

export const boardKeys = { all: [...planningKey, 'board'] as const };

export const boardOptions = () =>
  queryOptions({
    queryKey: boardKeys.all,
    queryFn: () => getBoard(),
    retry: (failures: number, error: Error) => !isRefused(error) && failures < 2,
    throwOnError: (_: Error, query: { state: { data: unknown } }) => query.state.data === undefined,
  });

type Move = { task: Task; status: TaskStatus; waitingFor?: string };

export function useBoardMutations() {
  const queryClient = useQueryClient();
  const refresh = () => refreshQueries(queryClient, planningKey);
  /** Shows the change before it is saved. */
  const change = async (id: string, next: (task: Task) => Task) => {
    await queryClient.cancelQueries({ queryKey: boardKeys.all });
    queryClient.setQueryData<Board>(
      planningKey,
      (board) =>
        board && {
          ...board,
          tasks: board.tasks.map((task) => (task.id === id ? next(task) : task)),
        },
    );
  };

  const move = useMutation({
    mutationFn: ({ task, status, waitingFor }: Move) =>
      moveTask({ data: { id: task.id, status, waitingFor } }),
    onMutate: ({ task, status, waitingFor }) =>
      change(task.id, (row) => ({
        ...row,
        status,
        waitingFor: waitingFor ?? null,
        doneAt: status === 'done' ? new Date().toISOString() : null,
      })),
    onSuccess: (_, { task, status }) =>
      toast.success(`“${task.title}” moved to ${statusLabels[status]}`, {
        action: {
          label: 'Undo',
          onClick: () =>
            move.mutate({
              task: { ...task, status },
              status: task.status,
              waitingFor: task.waitingFor ?? undefined,
            }),
        },
      }),
    onError: saveFailed,
    onSettled: refresh,
  });

  return {
    move,
    save: useSave(
      planningKey,
      (data: Parameters<typeof saveTask>[0]['data']) => saveTask({ data }),
      'Card saved',
    ),
    remove: useRemove(
      planningKey,
      (id) => removeTask({ data: id }),
      (id) => restoreTask({ data: id }),
      'Card',
    ),
    tick: useMutation({
      mutationFn: (data: { id: string; stepId: string; done: boolean }) => tickStep({ data }),
      onMutate: ({ id, stepId, done }) =>
        change(id, (task) => ({
          ...task,
          checklist: task.checklist.map((step) => (step.id === stepId ? { ...step, done } : step)),
        })),
      onError: saveFailed,
      onSettled: refresh,
    }),
    saveNote: useSave(
      planningKey,
      (data: Parameters<typeof saveNote>[0]['data']) => saveNote({ data }),
      'Note saved',
    ),
    removeNote: useRemove(
      planningKey,
      (id) => removeNote({ data: id }),
      (id) => restoreNote({ data: id }),
      'Note',
    ),
    pinNote: useMutation({
      mutationFn: (data: { id: string; pinned: boolean }) => pinNote({ data }),
      onSuccess: (_, { pinned }) => toast.success(pinned ? 'Pinned to the top' : 'Unpinned'),
      onError: saveFailed,
      onSettled: refresh,
    }),
  };
}
