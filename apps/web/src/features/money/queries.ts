import type { Expense } from '@oo27/core/expenses';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { saveFailed, useRemove, useSave } from '@/features/admin/use-save.ts';
import { refreshQueries } from '@/lib/refresh.ts';
import {
  addToExpenses,
  getMoney,
  removeCalculation,
  removeExpense,
  removePayment,
  restoreCalculation,
  restoreExpense,
  restorePayment,
  saveBudgets,
  saveCalculation,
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

export function useMoneyMutations() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return {
    save: useSave(
      moneyKeys.all,
      (data: Parameters<typeof saveExpense>[0]['data']) => saveExpense({ data }),
      'Expense saved',
    ),
    remove: useRemove(
      moneyKeys.all,
      (id) => removeExpense({ data: id }),
      (id) => restoreExpense({ data: id }),
      'Expense',
    ),
    pay: useSave(
      moneyKeys.all,
      (data: Parameters<typeof savePayment>[0]['data']) => savePayment({ data }),
      'Payment saved',
    ),
    removePayment: useRemove(
      moneyKeys.all,
      (id) => removePayment({ data: id }),
      (id) => restorePayment({ data: id }),
      'Payment',
    ),
    saveCalculation: useSave(
      moneyKeys.all,
      (data: Parameters<typeof saveCalculation>[0]['data']) => saveCalculation({ data }),
      'Calculation saved',
    ),
    removeCalculation: useRemove(
      moneyKeys.all,
      (id) => removeCalculation({ data: id }),
      (id) => restoreCalculation({ data: id }),
      'Calculation',
    ),
    addToExpenses: useMutation({
      mutationFn: (data: Parameters<typeof addToExpenses>[0]['data']) => addToExpenses({ data }),
      onSuccess: (added) => {
        if (added === 0) toast.info('That is already in your expenses.');
        else {
          toast.success(added === 1 ? 'Added to your expenses' : `${added} expenses added`, {
            action: {
              label: 'See expenses',
              onClick: () => navigate({ to: '/admin/money', search: { tab: 'expenses' } }),
            },
          });
        }
      },
      onError: saveFailed,
      onSettled: () => refreshQueries(queryClient, moneyKeys.all),
    }),
    saveBudgets: useSave(
      moneyKeys.all,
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
      onError: saveFailed,
      onSettled: () => refreshQueries(queryClient, moneyKeys.all),
    }),
  };
}
