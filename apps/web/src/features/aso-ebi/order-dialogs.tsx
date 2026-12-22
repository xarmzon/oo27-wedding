import { formatNaira } from '@oo27/core/money';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@oo27/ui/components/alert-dialog';
import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import { OrderForm } from './order-form.tsx';
import { PaymentForm } from './payment-form.tsx';
import { type Order, useOrderMutations } from './queries.ts';

export type OrderDialog = { type: 'edit' | 'pay' | 'cancel' | 'delete'; order: Order };
export type OpenDialog = (dialog: OrderDialog) => void;

type Props = { dialog: OrderDialog | null; close: () => void; isMobile: boolean };

export function OrderDialogs({ dialog, close, isMobile }: Props) {
  const onOpenChange = (open: boolean) => {
    if (!open) close();
  };
  const isForm = dialog?.type === 'edit' || dialog?.type === 'pay';
  return (
    <>
      <Drawer
        open={isForm}
        onOpenChange={onOpenChange}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>
          {dialog?.type === 'edit' && <OrderForm order={dialog.order} close={close} />}
          {dialog?.type === 'pay' && <PaymentForm order={dialog.order} close={close} />}
        </DrawerContent>
      </Drawer>
      <AlertDialog open={dialog !== null && !isForm} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          {dialog && !isForm && <Confirm {...dialog} close={close} />}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Confirm({ type, order, close }: OrderDialog & { close: () => void }) {
  const { remove, setStatus } = useOrderMutations();
  const isCancel = type === 'cancel';
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {isCancel ? 'Cancel' : 'Delete'} {order.name}’s order?
        </AlertDialogTitle>
        <AlertDialogDescription>
          {order.amountPaidKobo > 0 &&
            `They have paid ${formatNaira(order.amountPaidKobo)}, so remember to refund it. `}
          {isCancel
            ? 'It stays in the list, but leaves the totals. You can reopen it at any time.'
            : 'It leaves the list and the totals. You can undo this for a few seconds.'}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep order</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          onClick={() => {
            if (isCancel) setStatus.mutate({ order, status: 'cancelled' });
            else remove.mutate(order.id);
            close();
          }}
        >
          {isCancel ? 'Cancel order' : 'Delete'}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
