import { formatNaira } from '@oo27/core/money';
import { daysUntil, formatDay } from '@oo27/core/time';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Swatches } from '../admin/swatches.tsx';
import { statusLabels } from './order-status.tsx';
import { type AsoPackage, packagesOptions, paymentDetailsOptions } from './queries.ts';

export function SummaryTab() {
  const { data: packages } = useQuery(packagesOptions());
  const { data: details } = useQuery(paymentDetailsOptions());
  if (!packages || !details) return <Skeleton className="h-96 rounded-2xl" />;

  const total = (key: 'units' | 'reservedKobo' | 'paidKobo' | 'owedKobo' | 'cancelledPaidKobo') =>
    packages.reduce((all, item) => all + item[key], 0);
  const refunds = total('cancelledPaidKobo');

  return (
    <div className="grid gap-4">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Figure label="Units reserved">{total('units')}</Figure>
        <Figure label="Worth">{formatNaira(total('reservedKobo'))}</Figure>
        <Figure label="Received">{formatNaira(total('paidKobo'))}</Figure>
        <Figure label="Left to pay">{formatNaira(total('owedKobo'))}</Figure>
      </dl>
      <p className="rounded-2xl border bg-secondary px-4 py-3">
        {details.deadline ? <Deadline iso={details.deadline} /> : 'No order deadline is set yet.'}
      </p>
      {refunds > 0 && (
        <p className="rounded-2xl border bg-card px-4 py-3">
          <strong>{formatNaira(refunds)}</strong> was paid on orders that are now cancelled. It
          isn’t in the totals above.
        </p>
      )}
      <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {packages.map((item) => (
          <PackageSummary key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-3 md:p-4">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="font-bold tabular-nums md:text-2xl">{children}</dd>
    </div>
  );
}

function Deadline({ iso }: { iso: string }) {
  const days = daysUntil(iso);
  if (days < 0) return `Orders closed on ${formatDay(iso)}.`;
  return (
    <>
      Orders close on <strong>{formatDay(iso)}</strong>,{' '}
      {days === 0 ? 'which is today' : days === 1 ? 'tomorrow' : `in ${days} days`}.
    </>
  );
}

function PackageSummary({ item }: { item: AsoPackage }) {
  const rows = [
    ...item.unitsByStatus.map(({ status, units }) => [statusLabels[status], units] as const),
    ['Worth', formatNaira(item.reservedKobo)],
    ['Received', formatNaira(item.paidKobo)],
    ['Left to pay', formatNaira(item.owedKobo)],
    [
      'Fabric to buy',
      item.yardsPerUnit === null
        ? 'Add yards to the package'
        : `${item.units * item.yardsPerUnit} yards`,
    ],
  ] as const;
  return (
    <li className="grid content-start gap-4 rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <Swatches colours={item.swatches} />
        <h2 className="font-semibold">{item.name}</h2>
      </div>
      <dl className="grid text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b py-2 last:border-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
