import type { Expense } from '@oo27/core/expenses';
import { whatsappUrl } from '@oo27/core/phone';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { Link } from '@tanstack/react-router';
import {
  BanknoteIcon,
  EllipsisIcon,
  MessageCircleIcon,
  PencilIcon,
  ReceiptTextIcon,
  ShoppingBagIcon,
  SquareKanbanIcon,
  Trash2Icon,
  UnlinkIcon,
} from 'lucide-react';
import type { OpenDialog } from './money-dialogs.tsx';
import { useMoneyMutations } from './queries.ts';

type Props = {
  expense: Expense;
  open: OpenDialog;
  /** Shown on its card already. */
  isOnCard?: boolean;
};

export function ExpenseMenu({ expense, open, isOnCard }: Props) {
  const { setBought, linkToCard } = useMoneyMutations();
  const { id, payments, bought, card } = expense;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Actions for ${expense.name}`} />}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => open({ type: 'pay', expense })}>
          <BanknoteIcon />
          Record payment
        </DropdownMenuItem>
        {payments.length > 0 && (
          <DropdownMenuItem onClick={() => open({ type: 'payments', expense })}>
            <ReceiptTextIcon />
            See payments ({payments.length})
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => setBought.mutate({ expense, bought: !bought })}>
          <ShoppingBagIcon />
          {bought ? 'Mark as not bought' : 'Mark as bought'}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => open({ type: 'expense', expense })}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        {isOnCard ? (
          <DropdownMenuItem
            onClick={() => linkToCard.mutate({ kind: 'expense', id, taskId: null })}
          >
            <UnlinkIcon />
            Take off this card
          </DropdownMenuItem>
        ) : (
          card && (
            <DropdownMenuItem render={<Link to="/admin/board" search={{ card: card.id }} />}>
              <SquareKanbanIcon />
              Open its card
            </DropdownMenuItem>
          )
        )}
        {expense.phoneE164 && (
          <DropdownMenuItem
            render={
              <a
                href={whatsappUrl(expense.phoneE164)}
                target="_blank"
                rel="noreferrer"
                aria-label="Message vendor on WhatsApp"
              />
            }
          >
            <MessageCircleIcon />
            Message vendor on WhatsApp
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => open({ type: 'delete', expense })}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
