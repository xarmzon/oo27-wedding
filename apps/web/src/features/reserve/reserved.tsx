import { formatNaira } from '@oo27/core/money';
import { Button } from '@oo27/ui/components/button';
import { useEffect, useRef } from 'react';
import { HeartBurst } from '../site/heart-burst.tsx';
import type { Order } from './orders.ts';

const summary = ({ form, packageName, totalKobo }: Order) =>
  `${form.qty} × ${packageName}, ${formatNaira(totalKobo)}`;

const button = 'h-12 rounded-[14px] border-onion bg-card px-4 text-base';

type Props = {
  /** The latest first. */
  orders: [Order, ...Order[]];
  isNew: boolean;
  /** Orders can still be made and changed. */
  isOpen: boolean;
  onChange: (order: Order) => void;
  onAdd: () => void;
};

export function Reserved({ orders, isNew, isOpen, onChange, onAdd }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  const [latest, ...others] = orders;
  useEffect(() => {
    if (isNew) title.current?.focus();
  }, [isNew]);
  return (
    <div className="relative rounded-[18px] bg-blush p-4.5 lg:p-6">
      {isNew && <HeartBurst />}
      <h3
        ref={title}
        tabIndex={-1}
        className="scroll-mt-24 break-words font-bold text-plum text-xl outline-none"
      >
        Reserved, {latest.form.name.trim().split(/\s+/)[0]}!
      </h3>
      <p className="mt-1.5 break-words text-[15px] text-muted-foreground leading-normal">
        {others.length === 0 && `${summary(latest)}. `}
        We’ll send payment and pickup details to your WhatsApp.
      </p>
      {others.length > 0 && (
        <ul aria-label="Your orders" className="mt-3 divide-y border-y">
          {orders.map((order) => (
            <li key={order.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 break-words text-[15px]">
                <span className="block font-semibold">{summary(order)}</span>
                <span className="text-muted-foreground text-sm">For {order.form.name}</span>
              </span>
              {isOpen && (
                <Button
                  variant="ghost"
                  className="h-11 flex-none px-3 text-[15px] text-plum-2 underline underline-offset-4"
                  onClick={() => onChange(order)}
                >
                  Change
                  <span className="sr-only">
                    {' '}
                    {summary(order)}, for {order.form.name}
                  </span>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {isOpen && (
        <div className="mt-4 grid gap-2.5 sm:flex">
          {others.length === 0 && (
            <Button variant="outline" className={button} onClick={() => onChange(latest)}>
              Change order
            </Button>
          )}
          <Button variant="outline" className={button} onClick={onAdd}>
            Order something else
          </Button>
        </div>
      )}
    </div>
  );
}
