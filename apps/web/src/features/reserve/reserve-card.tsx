import { useState } from 'react';
import type { getHome } from '@/server/home.ts';
import { useLive } from '../site/use-live.ts';
import { keepOrder, type Order, useOrders } from './orders.ts';
import { ReserveFields } from './reserve-fields.tsx';
import { Reserved } from './reserved.tsx';

export type Package = Awaited<ReturnType<typeof getHome>>['asoPackages'][number];

export function ReserveCard({
  packages,
  turnstileKey,
}: {
  packages: Package[];
  turnstileKey: string;
}) {
  const [latest, ...others] = useOrders();
  const live = useLive()?.asoEbi;
  /** The order being changed, or `new` for one more. */
  const [open, setOpen] = useState<Order | 'new' | null>(null);
  const [isNew, setIsNew] = useState(false);

  const isOpen = live?.isOpen ?? true;
  const soldOut = live?.soldOut ?? [];
  const show = (next: typeof open) => {
    setIsNew(false);
    setOpen(next);
  };

  if (latest && !(open && isOpen)) {
    return (
      <Reserved
        orders={[latest, ...others]}
        isNew={isNew}
        isOpen={isOpen}
        onChange={show}
        onAdd={() => show('new')}
      />
    );
  }
  if (!isOpen) {
    return <Notice>Thank you to everyone who is dressing the part with us.</Notice>;
  }
  const changing = open === 'new' ? null : open;
  if (!changing && packages.every(({ id }) => soldOut.includes(id))) {
    return <Notice>It’s all taken! Thank you for dressing the part with us.</Notice>;
  }
  return (
    <ReserveFields
      key={changing?.id ?? 'new'}
      packages={packages}
      soldOut={soldOut}
      turnstileKey={turnstileKey}
      order={changing}
      onBack={latest && (() => show(null))}
      onDone={(order) => {
        keepOrder(order, changing?.id);
        setIsNew(true);
        setOpen(null);
      }}
    />
  );
}

const Notice = ({ children }: { children: string }) => (
  <p className="py-6 text-center font-semibold text-lg text-plum">{children}</p>
);
