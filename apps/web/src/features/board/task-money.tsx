import type { Task } from '@oo27/core/board';
import { moneyOn } from '@oo27/core/board-money';
import { formatNaira } from '@oo27/core/money';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import {
  CalculatorIcon,
  EllipsisIcon,
  LinkIcon,
  PencilIcon,
  PlusIcon,
  UnlinkIcon,
  WalletIcon,
} from 'lucide-react';
import { AddMenu } from '../calculations/add-menu.tsx';
import { ExpenseMenu } from '../money/expense-actions.tsx';
import { ExpenseBadge, Paid } from '../money/expense-status.tsx';
import type { MoneyDialog } from '../money/money-dialogs.tsx';
import { type Money, useMoneyMutations } from '../money/queries.ts';
import type { OpenDialog } from './board-dialogs.tsx';

type Props = {
  task: Task;
  money: Money;
  open: OpenDialog;
  openMoney: (dialog: MoneyDialog) => void;
};

/** What a card costs: its expenses, and the calculations behind them. */
export function TaskMoney({ task, money, open, openMoney }: Props) {
  const { linkToCard } = useMoneyMutations();
  const { expenses, calculations, plannedKobo, paidKobo, owedKobo } = moneyOn(task.id, money);
  return (
    <section aria-labelledby="card-money" className="grid gap-3">
      <div className="flex items-center justify-between gap-4">
        <h3 id="card-money" className="font-semibold">
          Money
        </h3>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            <PlusIcon />
            Add money
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuItem onClick={() => open({ type: 'expense', task })}>
              <WalletIcon />
              New expense
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => open({ type: 'calculation', task })}>
              <CalculatorIcon />
              New calculation
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => open({ type: 'link', task })}>
              <LinkIcon />
              Choose one you already have
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {expenses.length + calculations.length === 0 && (
        <p className="text-muted-foreground text-sm">
          Nothing yet. Add what this costs, and the card shows what is paid and what is left.
        </p>
      )}
      {expenses.length > 0 && (
        <>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 rounded-xl bg-secondary px-3.5 py-3 text-sm">
            <Total label="Planned" kobo={plannedKobo} />
            <Total label="Paid" kobo={paidKobo} />
            <Total label="Still to pay" kobo={owedKobo} />
          </dl>
          <ul aria-label="Expenses" className="grid divide-y">
            {expenses.map((expense) => (
              <li key={expense.id} className="flex items-start gap-2 py-2">
                <div className="grid min-w-0 flex-1 gap-0.5 text-sm">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 break-words font-medium">
                    {expense.name}
                    <ExpenseBadge expense={expense} />
                  </p>
                  <p>
                    <Paid expense={expense} />
                  </p>
                </div>
                <ExpenseMenu expense={expense} open={openMoney} isOnCard />
              </li>
            ))}
          </ul>
        </>
      )}
      {calculations.length > 0 && (
        <ul aria-label="Calculations" className="grid gap-2">
          {calculations.map(({ calculation, totalKobo }) => (
            <li key={calculation.id} className="grid gap-2 rounded-xl border p-3 text-sm">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium">{calculation.name}</p>
                  <p className="text-muted-foreground">Calculated: {formatNaira(totalKobo)}</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        className="-mt-1.5 -mr-2"
                        aria-label={`Actions for ${calculation.name}`}
                      />
                    }
                  >
                    <EllipsisIcon />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem
                      onClick={() => open({ type: 'calculation', task, calculation })}
                    >
                      <PencilIcon />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        linkToCard.mutate({
                          kind: 'calculation',
                          id: calculation.id,
                          taskId: null,
                        })
                      }
                    >
                      <UnlinkIcon />
                      Take off this card
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <AddMenu calculation={calculation} money={money} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const Total = ({ label, kobo }: { label: string; kobo: number }) => (
  <div>
    <dt className="text-muted-foreground text-xs">{label}</dt>
    <dd className="font-semibold tabular-nums">{formatNaira(kobo)}</dd>
  </div>
);
