import { ORDERS_PER_PAGE, type OrderSearch } from '@oo27/core/aso-ebi';
import { type OrderStatus, orderStatuses } from '@oo27/core/enums';
import { formatNaira } from '@oo27/core/money';
import { Button } from '@oo27/ui/components/button';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@oo27/ui/components/toggle-group';
import { useQuery } from '@tanstack/react-query';
import { DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { exportOrders } from '@/server/admin/aso-ebi.ts';
import { Choice } from '../admin/choice.tsx';
import { ClearFilters } from '../admin/clear-filters.tsx';
import { downloadFile } from '../admin/download-file.ts';
import { Pages } from '../admin/pages.tsx';
import { SearchBox } from '../admin/search-box.tsx';
import { type OrderDialog, OrderDialogs } from './order-dialogs.tsx';
import { OrderCards, OrderTable } from './order-list.tsx';
import { statusLabels } from './order-status.tsx';
import { type OrderList, orderListOptions, packagesOptions } from './queries.ts';

type Props = {
  search: OrderSearch;
  onChange: (change: Partial<OrderSearch>) => void;
  isMobile: boolean;
};

export function OrdersTab({ search, onChange, isMobile }: Props) {
  const { data } = useQuery(orderListOptions(search));
  const { data: packages } = useQuery(packagesOptions());
  const [text, setText] = useState(search.q ?? '');
  const [dialog, setDialog] = useState<OrderDialog | null>(null);

  const totals = data?.totals ?? [];
  const shown = totals.filter(({ status }) => !search.status || status === search.status);
  const count = sum(shown, 'orders');
  const filtered = Boolean(search.q || search.status || search.package);
  const clear = () => {
    setText('');
    onChange({ q: undefined, status: undefined, package: undefined });
  };

  return (
    <div className="grid gap-4">
      <div className="grid items-end gap-3 min-[360px]:grid-cols-2 md:flex">
        <SearchBox
          text={text}
          onText={setText}
          searched={search.q ?? ''}
          onSearch={(q) => onChange({ q })}
        />
        <Choice
          label="Package"
          value={search.package ?? ''}
          options={[
            { value: '', label: 'Every package' },
            ...(packages ?? []).map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onChange={(id) => onChange({ package: id || undefined })}
        />
        {filtered && <ClearFilters onClick={clear} />}
      </div>
      <StatusFilter
        value={search.status}
        totals={totals}
        onChange={(status) => onChange({ status })}
      />
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto" aria-live="polite">
          {data && <Totals totals={shown} />}
        </p>
        {count > 0 && (
          <Button
            variant="outline"
            onClick={() => downloadFile('aso-ebi-orders', exportOrders({ data: search }))}
          >
            <DownloadIcon />
            Export
          </Button>
        )}
      </div>
      {!data && <Skeleton className="h-96 rounded-2xl" />}
      {data?.rows.length === 0 && (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="max-w-md text-balance text-muted-foreground">
            {filtered || search.page > 1
              ? 'No orders match what you’re looking for.'
              : 'Nobody has ordered yet. Orders show up here when guests reserve aso-ebi on the site.'}
          </p>
          {(filtered || search.page > 1) && <Button onClick={clear}>Show every order</Button>}
        </div>
      )}
      {data &&
        data.rows.length > 0 &&
        (isMobile ? (
          <OrderCards orders={data.rows} open={setDialog} />
        ) : (
          <OrderTable orders={data.rows} open={setDialog} />
        ))}
      <Pages
        page={search.page}
        last={Math.ceil(count / ORDERS_PER_PAGE)}
        go={(page) => onChange({ page })}
      />
      <OrderDialogs dialog={dialog} close={() => setDialog(null)} isMobile={isMobile} />
    </div>
  );
}

type TotalRow = OrderList['totals'][number];
const sum = (rows: TotalRow[], key: Exclude<keyof TotalRow, 'status'>) =>
  rows.reduce((all, row) => all + row[key], 0);

function Totals({ totals }: { totals: TotalRow[] }) {
  const orders = sum(totals, 'orders');
  const live = totals.filter(({ status }) => status !== 'cancelled');
  const cancelled = orders - sum(live, 'orders');
  const counted = live.length > 0 ? live : totals;
  const units = sum(counted, 'units');
  return (
    <>
      <strong>{orders}</strong> {orders === 1 ? 'order' : 'orders'}
      {live.length > 0 && cancelled > 0 && ` (${cancelled} cancelled)`} · <strong>{units}</strong>{' '}
      {units === 1 ? 'unit' : 'units'} ·{' '}
      <strong>{formatNaira(sum(counted, 'amountPaidKobo'))}</strong> paid of{' '}
      {formatNaira(sum(counted, 'totalKobo'))}
    </>
  );
}

function StatusFilter(props: {
  value: OrderStatus | undefined;
  totals: TotalRow[];
  onChange: (status: OrderStatus | undefined) => void;
}) {
  const options = [
    { value: 'all' as const, label: 'All', count: sum(props.totals, 'orders') },
    ...orderStatuses.map((status) => ({
      value: status,
      label: statusLabels[status],
      count: props.totals.find((total) => total.status === status)?.orders ?? 0,
    })),
  ];
  return (
    <ToggleGroup
      aria-label="Status"
      variant="outline"
      className="-mx-4 w-auto max-w-[100vw] overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0"
      value={[props.value ?? 'all']}
      onValueChange={([chosen]) =>
        props.onChange(orderStatuses.find((status) => status === chosen))
      }
    >
      {options.map(({ value, label, count }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          className="bg-card aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {label} <span className="tabular-nums opacity-80">{count}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
