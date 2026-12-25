import { type Expense, payerLabels } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { formatDay } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import {
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@oo27/ui/components/drawer';
import { PencilIcon, Trash2Icon } from 'lucide-react';
import { Paid } from './expense-status.tsx';
import type { OpenDialog } from './money-dialogs.tsx';

export function Payments({ expense, open }: { expense: Expense; open: OpenDialog }) {
  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Payments</DrawerTitle>
        <DrawerDescription>
          {expense.name} · {formatNaira(expense.totalKobo)}
        </DrawerDescription>
      </DrawerHeader>
      <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-4">
        <p className="font-semibold">
          <Paid expense={expense} />
        </p>
        <ul className="grid gap-3">
          {expense.payments.map((payment) => {
            const amount = formatNaira(payment.amountKobo);
            const day = formatDay(payment.paidOn);
            return (
              <li
                key={payment.id}
                className="flex items-center gap-1 rounded-2xl border bg-card p-3"
              >
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <p className="font-semibold tabular-nums">{amount}</p>
                  <p className="text-muted-foreground text-sm">
                    {payerLabels[payment.paidBy]} · {day}
                  </p>
                  {payment.reference && (
                    <p className="break-words text-muted-foreground text-sm">{payment.reference}</p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${amount} paid on ${day}`}
                  onClick={() => open({ type: 'pay', expense, payment })}
                >
                  <PencilIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${amount} paid on ${day}`}
                  onClick={() => open({ type: 'delete-payment', expense, payment })}
                >
                  <Trash2Icon />
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
      <DrawerFooter className="flex-row border-t pt-4">
        <Button className="flex-1" onClick={() => open({ type: 'pay', expense })}>
          Record payment
        </Button>
        <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
      </DrawerFooter>
    </>
  );
}
