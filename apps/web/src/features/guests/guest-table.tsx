import { formatPhone, whatsappUrl } from '@oo27/core/phone';
import type { SignupSearch, signupSorts } from '@oo27/core/signups';
import { formatDay } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import { Checkbox } from '@oo27/ui/components/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@oo27/ui/components/table';
import {
  createColumnHelper,
  type RowSelectionState,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react';
import { type Dispatch, type SetStateAction, useMemo } from 'react';
import type { OpenDialog } from './dialogs.tsx';
import { GuestMenu } from './guest-menu.tsx';
import { DuplicateBadge, StatusBadge } from './guest-status.tsx';
import type { Guest } from './queries.ts';

const features = tableFeatures({ rowSelectionFeature });
const helper = createColumnHelper<typeof features, Guest>();

const sortable: Record<string, (typeof signupSorts)[number]> = {
  name: 'name',
  partySize: 'party',
  createdAt: 'date',
};

const createColumns = (open: OpenDialog) =>
  helper.columns([
    helper.display({
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          aria-label="Select every guest on this page"
          checked={table.getIsAllRowsSelected()}
          indeterminate={table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()}
          onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Select ${row.original.name}`}
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
        />
      ),
    }),
    helper.accessor('name', {
      header: 'Name',
      cell: ({ row: { original: guest } }) => (
        <div className="grid justify-items-start gap-1 whitespace-normal">
          <span className="font-medium">{guest.name}</span>
          {guest.hasDuplicate && <DuplicateBadge />}
          {guest.adminNote && (
            <span className="line-clamp-2 text-muted-foreground text-xs">{guest.adminNote}</span>
          )}
        </div>
      ),
    }),
    helper.accessor('partySize', { header: 'People' }),
    helper.accessor('fromCity', { header: 'Coming from' }),
    helper.accessor('phoneE164', {
      header: 'Phone',
      cell: ({ getValue }) => {
        const phone = getValue();
        return phone ? (
          <a
            href={whatsappUrl(phone)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center text-plum-2 underline underline-offset-4"
          >
            {formatPhone(phone)}
          </a>
        ) : (
          <span className="text-muted-foreground">None</span>
        );
      },
    }),
    helper.accessor('whatsappOptIn', {
      header: 'WhatsApp updates',
      cell: ({ getValue }) => (getValue() ? 'Yes' : 'No'),
    }),
    helper.accessor('status', {
      header: 'Status',
      cell: ({ getValue }) => <StatusBadge status={getValue()} />,
    }),
    helper.accessor('createdAt', {
      header: 'Signed up',
      cell: ({ getValue }) => formatDay(getValue()),
    }),
    helper.display({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => <GuestMenu guest={row.original} open={open} />,
    }),
  ]);

type Props = {
  guests: Guest[];
  search: SignupSearch;
  onSort: (change: Pick<SignupSearch, 'sort' | 'dir'>) => void;
  selection: RowSelectionState;
  onSelect: Dispatch<SetStateAction<RowSelectionState>>;
  open: OpenDialog;
};

export function GuestTable({ guests, search, onSort, selection, onSelect, open }: Props) {
  const columns = useMemo(() => createColumns(open), [open]);
  const table = useTable({
    features,
    columns,
    data: guests,
    getRowId: (guest) => guest.id,
    state: { rowSelection: selection },
    onRowSelectionChange: onSelect,
  });

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const sort = sortable[header.column.id];
                const direction = sort === search.sort ? search.dir : undefined;
                return (
                  <TableHead
                    key={header.id}
                    aria-sort={direction && (direction === 'asc' ? 'ascending' : 'descending')}
                  >
                    {sort ? (
                      <Button
                        variant="ghost"
                        className="-ml-3 px-3"
                        onClick={() => {
                          const first = sort === 'name' ? 'asc' : 'desc';
                          const other = direction === 'asc' ? 'desc' : 'asc';
                          onSort({ sort, dir: direction ? other : first });
                        }}
                      >
                        <table.FlexRender header={header} />
                        {direction === 'asc' && <ArrowUpIcon />}
                        {direction === 'desc' && <ArrowDownIcon />}
                        {!direction && <ArrowUpDownIcon className="text-muted-foreground" />}
                      </Button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id} data-state={row.getIsSelected() ? 'selected' : undefined}>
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
