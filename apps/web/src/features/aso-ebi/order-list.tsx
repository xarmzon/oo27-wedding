import { owedKobo } from '@oo27/core/aso-ebi';
import { formatNaira } from '@oo27/core/money';
import { formatDay } from '@oo27/core/time';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@oo27/ui/components/table';
import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import { useMemo } from 'react';
import { NextStep, OrderMenu } from './order-actions.tsx';
import type { OpenDialog } from './order-dialogs.tsx';
import { StatusBadge } from './order-status.tsx';
import type { Order } from './queries.ts';

type Props = { orders: Order[]; open: OpenDialog };

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, Order>();

function Paid({ order }: { order: Order }) {
  const owed = owedKobo(order);
  return (
    <>
      {formatNaira(order.amountPaidKobo)}
      {owed > 0 && order.status !== 'cancelled' && (
        <span className="block text-muted-foreground text-xs">{formatNaira(owed)} left</span>
      )}
    </>
  );
}

const createColumns = (open: OpenDialog) =>
  helper.columns([
    helper.accessor('name', {
      header: 'Name',
      cell: ({ row: { original: order } }) => (
        <div className="grid gap-1 whitespace-normal">
          <span className="font-medium">{order.name}</span>
          {order.adminNote && (
            <span className="line-clamp-2 text-muted-foreground text-xs">{order.adminNote}</span>
          )}
        </div>
      ),
    }),
    helper.accessor('packageName', { header: 'Package' }),
    helper.accessor('qty', { header: 'Quantity' }),
    helper.accessor('totalKobo', {
      header: 'Total',
      cell: ({ getValue }) => formatNaira(getValue()),
    }),
    helper.accessor('amountPaidKobo', {
      header: 'Paid',
      cell: ({ row }) => <Paid order={row.original} />,
    }),
    helper.accessor('status', {
      header: 'Status',
      cell: ({ getValue }) => <StatusBadge status={getValue()} />,
    }),
    helper.accessor('createdAt', {
      header: 'Ordered',
      cell: ({ getValue }) => formatDay(getValue()),
    }),
    helper.display({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <NextStep order={row.original} open={open} />
          <OrderMenu order={row.original} open={open} />
        </div>
      ),
    }),
  ]);

export function OrderTable({ orders, open }: Props) {
  const columns = useMemo(() => createColumns(open), [open]);
  const table = useTable({ features, columns, data: orders, getRowId: ({ id }) => id });
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead key={header.id}>
                  <table.FlexRender header={header} />
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id}>
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function OrderCards({ orders, open }: Props) {
  return (
    <ul className="grid gap-3">
      {orders.map((order) => (
        <li key={order.id} className="grid gap-3 rounded-2xl border bg-card p-4">
          <div className="flex items-start gap-2">
            <div className="grid min-w-0 flex-1 gap-1">
              <h2 className="break-words font-semibold">{order.name}</h2>
              <p className="text-muted-foreground text-sm">
                {order.qty} × {order.packageName} · {formatDay(order.createdAt)}
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Total</dt>
              <dd className="font-medium">{formatNaira(order.totalKobo)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Paid</dt>
              <dd className="font-medium">
                <Paid order={order} />
              </dd>
            </div>
          </dl>
          {order.adminNote && (
            <p className="line-clamp-2 text-muted-foreground text-sm">{order.adminNote}</p>
          )}
          <div className="flex gap-2 *:first:flex-1 *:only:ml-auto *:only:flex-none">
            <NextStep order={order} open={open} />
            <OrderMenu order={order} open={open} />
          </div>
        </li>
      ))}
    </ul>
  );
}
