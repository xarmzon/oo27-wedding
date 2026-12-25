import type { Expense } from '@oo27/core/expenses';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { refreshQueries } from '@/lib/refresh.ts';
import {
  getMoney,
  removeExpense,
  removePayment,
  restoreExpense,
  restorePayment,
  saveBudgets,
  saveExpense,
  savePayment,
  setBought,
} from '@/server/admin/money.ts';

export type Money = Awaited<ReturnType<typeof getMoney>>;

export const moneyKeys = { all: ['admin', 'money'] as const };

export const moneyOptions = () =>
  queryOptions({
    queryKey: moneyKeys.all,
    queryFn: () => getMoney(),
    retry: (failures: number, error: Error) => !isRefused(error) && failures < 2,
    throwOnError: (_: Error, query: { state: { data: unknown } }) => query.state.data === undefined,
  });

const failed = () => toast.error('That didn’t save. Check your connection and try again.');

function useSave<Data>(mutationFn: (data: Data) => Promise<unknown>, saved: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => toast.success(saved),
    onError: failed,
    onSettled: () => refreshQueries(queryClient, moneyKeys.all),
  });
}

function useRemove(
  remove: (id: string) => Promise<unknown>,
  restore: (id: string) => Promise<unknown>,
  noun: string,
) {
  const queryClient = useQueryClient();
  const undo = useSave(restore, `${noun} brought back`);
  return useMutation({
    mutationFn: remove,
    onSuccess: (_, id) =>
      toast.success(`${noun} deleted`, {
        duration: 10_000,
        action: { label: 'Undo', onClick: () => undo.mutate(id) },
      }),
    onError: failed,
    onSettled: () => refreshQueries(queryClient, moneyKeys.all),
  });
}

export function useMoneyMutations() {
  const queryClient = useQueryClient();
  return {
    save: useSave(
      (data: Parameters<typeof saveExpense>[0]['data']) => saveExpense({ data }),
      'Expense saved',
    ),
    remove: useRemove(
      (id) => removeExpense({ data: id }),
      (id) => restoreExpense({ data: id }),
      'Expense',
    ),
    pay: useSave(
      (data: Parameters<typeof savePayment>[0]['data']) => savePayment({ data }),
      'Payment saved',
    ),
    removePayment: useRemove(
      (id) => removePayment({ data: id }),
      (id) => restorePayment({ data: id }),
      'Payment',
    ),
    saveBudgets: useSave(
      (data: Parameters<typeof saveBudgets>[0]['data']) => saveBudgets({ data }),
      'Budgets saved',
    ),
    setBought: useMutation({
      mutationFn: ({ expense, bought }: { expense: Expense; bought: boolean }) =>
        setBought({ data: { id: expense.id, bought } }),
      onMutate: async ({ expense, bought }) => {
        await queryClient.cancelQueries({ queryKey: moneyKeys.all });
        queryClient.setQueryData<Money>(moneyKeys.all, (money) =>
          money
            ? {
                ...money,
                expenses: money.expenses.map((row) =>
                  row.id === expense.id ? { ...row, bought } : row,
                ),
              }
            : money,
        );
      },
      onSuccess: (_, { expense, bought }) =>
        toast.success(`${expense.name}: ${bought ? 'bought' : 'not bought yet'}`),
      onError: failed,
      onSettled: () => refreshQueries(queryClient, moneyKeys.all),
    }),
  };
}
