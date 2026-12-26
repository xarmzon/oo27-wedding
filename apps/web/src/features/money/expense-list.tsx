import { categoryLabels, type Expense, sideLabels } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatDay } from '@oo27/core/time';
import { Badge } from '@oo27/ui/components/badge';
import { Button } from '@oo27/ui/components/button';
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
import { ExpenseMenu } from './expense-actions.tsx';
import { dueText, Estimate, ExpenseBadge, Paid } from './expense-status.tsx';
import type { OpenDialog } from './money-dialogs.tsx';
import { OnCard } from './on-card.tsx';

type Props = { expenses: Expense[]; open: OpenDialog };

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, Expense>();

const about = ({ side, category, vendor }: Expense) =>
  [sideLabels[side], category && categoryLabels[category], vendor].filter(Boolean).join(' · ');

function Badges({ expense }: { expense: Expense }) {
  return (
    <span className="flex flex-wrap gap-1">
      <ExpenseBadge expense={expense} />
      {expense.bought && <Badge variant="secondary">Bought</Badge>}
    </span>
  );
}

function Cost({ expense }: { expense: Expense }) {
  const { totalKobo, qty, unitPriceKobo } = expense;
  return (
    <>
      {formatNaira(totalKobo)}
      {qty > 1 && (
        <span className="block font-normal text-muted-foreground text-xs">
          {qty.toLocaleString('en-GB')} × {formatNaira(unitPriceKobo)}
        </span>
      )}
      <Estimate expense={expense} />
    </>
  );
}

const createColumns = (open: OpenDialog) =>
  helper.columns([
    helper.accessor('name', {
      header: 'Name',
      cell: ({ row: { original: expense } }) => (
        <div className="grid min-w-40 gap-1 whitespace-normal">
          <span className="font-medium">{expense.name}</span>
          <span className="text-muted-foreground text-xs">{about(expense)}</span>
          <OnCard card={expense.card} />
          {expense.note && (
            <span className="line-clamp-2 text-muted-foreground text-xs">{expense.note}</span>
          )}
        </div>
      ),
    }),
    helper.accessor('totalKobo', {
      header: 'Total',
      cell: ({ row }) => <Cost expense={row.original} />,
    }),
    helper.accessor('paidKobo', {
      header: 'Paid',
      cell: ({ row }) => <Paid expense={row.original} />,
    }),
    helper.accessor('dueOn', {
      header: 'Pay by',
      cell: ({ getValue }) => {
        const day = getValue();
        return day ? formatDay(day) : <span className="text-muted-foreground">No date</span>;
      },
    }),
    helper.display({
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <Badges expense={row.original} />,
    }),
    helper.display({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <ExpenseMenu expense={row.original} open={open} />
        </div>
      ),
    }),
  ]);

export function ExpenseTable({ expenses, open }: Props) {
  const columns = useMemo(() => createColumns(open), [open]);
  const table = useTable({ features, columns, data: expenses, getRowId: ({ id }) => id });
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

export function ExpenseCards({ expenses, open }: Props) {
  return (
    <ul className="grid gap-3">
      {expenses.map((expense) => (
        <li key={expense.id} className="grid gap-3 rounded-2xl border bg-card p-4">
          <div className="grid gap-1">
            <div className="flex items-start justify-between gap-2">
              <h2 className="min-w-0 break-words font-semibold">{expense.name}</h2>
              <Badges expense={expense} />
            </div>
            <p className="text-muted-foreground text-sm">{about(expense)}</p>
            <OnCard card={expense.card} />
            {expense.dueOn && expense.owedKobo > 0 && (
              <p className="text-muted-foreground text-sm">Pay by {dueText(expense.dueOn)}</p>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Total</dt>
              <dd className="font-medium">
                <Cost expense={expense} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Payments</dt>
              <dd className="font-medium">
                <Paid expense={expense} />
              </dd>
            </div>
          </dl>
          {expense.note && (
            <p className="line-clamp-2 text-muted-foreground text-sm">{expense.note}</p>
          )}
          <div className="flex items-center gap-2">
            {expense.owedKobo > 0 && (
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => open({ type: 'pay', expense })}
              >
                Record payment
              </Button>
            )}
            <span className="ml-auto">
              <ExpenseMenu expense={expense} open={open} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
