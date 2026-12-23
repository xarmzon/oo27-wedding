import { fillPaymentMessage, owedKobo } from '@oo27/core/aso-ebi';
import type { OrderStatus } from '@oo27/core/enums';
import { whatsappUrl } from '@oo27/core/phone';
import { formatDay } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { useQuery } from '@tanstack/react-query';
import {
  BanIcon,
  BanknoteIcon,
  CheckCheckIcon,
  EllipsisIcon,
  type LucideIcon,
  MessageCircleIcon,
  PackageCheckIcon,
  PencilIcon,
  Trash2Icon,
  Undo2Icon,
} from 'lucide-react';
import type { OpenDialog } from './order-dialogs.tsx';
import {
  type Order,
  type PaymentDetails,
  paymentDetailsOptions,
  useOrderMutations,
} from './queries.ts';

type Props = { order: Order; open: OpenDialog };
type Step = { status: OrderStatus; label: string; icon: LucideIcon };

const next: Partial<Record<OrderStatus, Step>> = {
  paid: { status: 'ready', label: 'Mark ready', icon: PackageCheckIcon },
  ready: { status: 'collected', label: 'Mark collected', icon: CheckCheckIcon },
  cancelled: { status: 'reserved', label: 'Reopen order', icon: Undo2Icon },
};
const back: Partial<Record<OrderStatus, Step>> = {
  ready: { status: 'paid', label: 'Back to paid', icon: Undo2Icon },
  collected: { status: 'ready', label: 'Back to ready', icon: Undo2Icon },
};

/** For the phone cards. The table has the same step in its menu. */
export function NextStep({ order, open }: Props) {
  const { setStatus } = useOrderMutations();
  const step = next[order.status];
  if (order.status === 'reserved') {
    return (
      <Button variant="outline" onClick={() => open({ type: 'pay', order })}>
        Record payment
      </Button>
    );
  }
  if (!step) return null;
  return (
    <Button variant="outline" onClick={() => setStatus.mutate({ order, status: step.status })}>
      {step.label}
    </Button>
  );
}

function messageUrl(order: Order, details: PaymentDetails | undefined) {
  const url = whatsappUrl(order.phoneE164);
  if (!details?.bank || !details.deadline) return url;
  if (order.status === 'cancelled' || owedKobo(order) === 0) return url;
  const text = fillPaymentMessage(details.message, {
    ...order,
    package: order.packageName,
    deadline: formatDay(details.deadline),
    bank: details.bank,
  });
  return `${url}?text=${encodeURIComponent(text)}`;
}

function NextStepItem({ order, open }: Props) {
  const { setStatus } = useOrderMutations();
  const step = next[order.status];
  if (order.status !== 'reserved' && !step) return null;
  return (
    <>
      {step ? (
        <DropdownMenuItem onClick={() => setStatus.mutate({ order, status: step.status })}>
          <step.icon />
          {step.label}
        </DropdownMenuItem>
      ) : (
        <DropdownMenuItem onClick={() => open({ type: 'pay', order })}>
          <BanknoteIcon />
          Record payment
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
    </>
  );
}

export function OrderMenu({ order, open, withNextStep }: Props & { withNextStep?: boolean }) {
  const { setStatus } = useOrderMutations();
  const { data: details } = useQuery(paymentDetailsOptions());
  const step = back[order.status];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Actions for ${order.name}`} />}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {withNextStep && <NextStepItem order={order} open={open} />}
        {order.phoneE164 && (
          <DropdownMenuItem
            render={
              <a
                href={messageUrl(order, details)}
                target="_blank"
                rel="noreferrer"
                aria-label="Message on WhatsApp"
              />
            }
          >
            <MessageCircleIcon />
            Message on WhatsApp
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => open({ type: 'edit', order })}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        {order.status !== 'reserved' && order.status !== 'cancelled' && owedKobo(order) > 0 && (
          <DropdownMenuItem onClick={() => open({ type: 'pay', order })}>
            <BanknoteIcon />
            Record payment
          </DropdownMenuItem>
        )}
        {step && (
          <DropdownMenuItem onClick={() => setStatus.mutate({ order, status: step.status })}>
            <step.icon />
            {step.label}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {order.status !== 'cancelled' && order.status !== 'collected' && (
          <DropdownMenuItem onClick={() => open({ type: 'cancel', order })}>
            <BanIcon />
            Cancel order
          </DropdownMenuItem>
        )}
        <DropdownMenuItem variant="destructive" onClick={() => open({ type: 'delete', order })}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
