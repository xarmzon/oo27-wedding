import type { Task } from '@oo27/core/board';
import type { Expense, ExpensePayment } from '@oo27/core/expenses';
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
import { BudgetForm } from './budget-form.tsx';
import { ExpenseForm } from './expense-form.tsx';
import { PaymentForm } from './payment-form.tsx';
import { Payments } from './payments.tsx';
import { type Money, useMoneyMutations } from './queries.ts';

type ConfirmDialog =
  | { type: 'delete'; expense: Expense }
  | { type: 'delete-payment'; expense: Expense; payment: ExpensePayment };
export type MoneyDialog =
  | { type: 'expense'; expense?: Expense; task?: Task }
  | { type: 'pay'; expense: Expense; payment?: ExpensePayment }
  | { type: 'payments'; expense: Expense }
  | { type: 'budgets' }
  | ConfirmDialog;
export type OpenDialog = (dialog: MoneyDialog) => void;

type Props = {
  dialog: MoneyDialog | null;
  money: Money;
  open: OpenDialog;
  close: () => void;
  isMobile: boolean;
};

export function MoneyDialogs({ dialog, money, open, close, isMobile }: Props) {
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) close();
  };
  const question =
    dialog?.type === 'delete' || dialog?.type === 'delete-payment' ? dialog : undefined;
  return (
    <>
      <Drawer
        open={dialog !== null && !question}
        onOpenChange={onOpenChange}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>
          {dialog?.type === 'expense' && (
            <ExpenseForm expense={dialog.expense} task={dialog.task} money={money} close={close} />
          )}
          {dialog?.type === 'pay' && (
            <PaymentForm expense={dialog.expense} payment={dialog.payment} close={close} />
          )}
          {dialog?.type === 'payments' && <Payments expense={dialog.expense} open={open} />}
          {dialog?.type === 'budgets' && <BudgetForm money={money} close={close} />}
        </DrawerContent>
      </Drawer>
      <AlertDialog open={question !== undefined} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          {question && <Confirm dialog={question} close={close} />}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Confirm({ dialog, close }: { dialog: ConfirmDialog; close: () => void }) {
  const { remove, removePayment } = useMoneyMutations();
  const { expense } = dialog;
  const isPayment = dialog.type === 'delete-payment';
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {isPayment
            ? `Delete the payment of ${formatNaira(dialog.payment.amountKobo)}?`
            : `Delete ${expense.name}?`}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {isPayment
            ? `It was for ${expense.name}, which will show that much more to pay.`
            : `It leaves the list, the totals and the budgets${
                expense.paidKobo > 0
                  ? `, with the ${formatNaira(expense.paidKobo)} paid for it`
                  : ''
              }.`}{' '}
          You can undo this for a few seconds.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{isPayment ? 'Keep payment' : 'Keep expense'}</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          onClick={() => {
            if (isPayment) removePayment.mutate(dialog.payment.id);
            else remove.mutate(expense.id);
            close();
          }}
        >
          Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
