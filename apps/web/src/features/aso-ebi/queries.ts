import type { OrderSearch } from '@oo27/core/aso-ebi';
import type { OrderStatus } from '@oo27/core/enums';
import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { refreshQueries } from '@/lib/refresh.ts';
import {
  listOrders,
  listPackages,
  paymentDetails,
  recordPayment,
  removeOrder,
  removePackage,
  reorderPackages,
  restoreOrder,
  restorePackage,
  savePackage,
  setOrderStatus,
  updateOrder,
} from '@/server/admin/aso-ebi.ts';
import { statusLabels } from './order-status.tsx';

export type OrderList = Awaited<ReturnType<typeof listOrders>>;
export type Order = OrderList['rows'][number];
export type AsoPackage = Awaited<ReturnType<typeof listPackages>>[number];
export type PaymentDetails = Awaited<ReturnType<typeof paymentDetails>>;

export const asoKeys = {
  all: ['admin', 'aso-ebi'] as const,
  orders: () => [...asoKeys.all, 'orders'] as const,
  orderList: (search: OrderSearch) => [...asoKeys.orders(), search] as const,
  packages: () => [...asoKeys.all, 'packages'] as const,
  paymentDetails: () => [...asoKeys.all, 'payment-details'] as const,
};

const loading = {
  retry: (failures: number, error: Error) => !isRefused(error) && failures < 2,
  throwOnError: (_: Error, query: { state: { data: unknown } }) => query.state.data === undefined,
};

export const orderListOptions = (search: OrderSearch) =>
  queryOptions({
    queryKey: asoKeys.orderList(search),
    queryFn: () => listOrders({ data: search }),
    placeholderData: keepPreviousData,
    ...loading,
  });

export const packagesOptions = () =>
  queryOptions({ queryKey: asoKeys.packages(), queryFn: () => listPackages(), ...loading });

export const paymentDetailsOptions = () =>
  queryOptions({
    queryKey: asoKeys.paymentDetails(),
    queryFn: () => paymentDetails(),
    ...loading,
  });

const failed = () => toast.error('That didn’t save. Check your connection and try again.');

function useSave<Data>(mutationFn: (data: Data) => Promise<unknown>, saved?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      if (saved) toast.success(saved);
    },
    onError: failed,
    onSettled: () => refreshQueries(queryClient, asoKeys.all),
  });
}

const undo = (onClick: () => void) => ({
  duration: 10_000,
  action: { label: 'Undo', onClick },
});

export function useOrderMutations() {
  const queryClient = useQueryClient();
  const refresh = () => refreshQueries(queryClient, asoKeys.all);
  const restore = useSave((id: string) => restoreOrder({ data: id }), 'Order brought back');
  const undoStatus = useSave(
    (data: { id: string; status: OrderStatus }) => setOrderStatus({ data }),
    'Status put back',
  );

  return {
    update: useSave(
      (data: Parameters<typeof updateOrder>[0]['data']) => updateOrder({ data }),
      'Order saved',
    ),
    pay: useSave(
      (data: Parameters<typeof recordPayment>[0]['data']) => recordPayment({ data }),
      'Payment recorded',
    ),
    setStatus: useMutation({
      mutationFn: ({ order, status }: { order: Order; status: OrderStatus }) =>
        setOrderStatus({ data: { id: order.id, status } }),
      onMutate: async ({ order, status }) => {
        await queryClient.cancelQueries({ queryKey: asoKeys.orders() });
        queryClient.setQueriesData<OrderList>({ queryKey: asoKeys.orders() }, (list) =>
          list
            ? {
                ...list,
                rows: list.rows.map((row) => (row.id === order.id ? { ...row, status } : row)),
              }
            : list,
        );
      },
      onSuccess: (_, { order, status }) =>
        toast.success(
          status === 'reserved'
            ? `${order.name}’s order is open again`
            : `${order.name}: ${statusLabels[status].toLowerCase()}`,
          undo(() => undoStatus.mutate({ id: order.id, status: order.status })),
        ),
      onError: failed,
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => removeOrder({ data: id }),
      onSuccess: (_, id) =>
        toast.success(
          'Order deleted',
          undo(() => restore.mutate(id)),
        ),
      onError: failed,
      onSettled: refresh,
    }),
  };
}

export function usePackageMutations() {
  const queryClient = useQueryClient();
  const refresh = () => refreshQueries(queryClient, asoKeys.all);
  const restore = useSave((id: string) => restorePackage({ data: id }), 'Package brought back');

  return {
    save: useSave(
      (data: Parameters<typeof savePackage>[0]['data']) => savePackage({ data }),
      'Package saved',
    ),
    reorder: useMutation({
      mutationFn: (ids: string[]) => reorderPackages({ data: { ids } }),
      onMutate: async (ids) => {
        await queryClient.cancelQueries({ queryKey: asoKeys.packages() });
        queryClient.setQueryData<AsoPackage[]>(asoKeys.packages(), (list) =>
          list?.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)),
        );
      },
      onError: failed,
      onSettled: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => removePackage({ data: id }),
      onSuccess: (_, id) =>
        toast.success(
          'Package deleted',
          undo(() => restore.mutate(id)),
        ),
      onError: failed,
      onSettled: refresh,
    }),
  };
}
