import { addedFrom, type Calculation, expensesFrom } from '@oo27/core/calculations';
import { formatNaira } from '@oo27/core/money';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { CheckIcon, PlusIcon } from 'lucide-react';
import { type Money, useMoneyMutations } from '../money/queries.ts';

type Props = {
  calculation: Calculation;
  money: Money;
  /** Names the calculation, for where it isn’t clear which one the button is about. */
  isNamed?: boolean;
};

export function AddMenu({ calculation, money, isNamed = false }: Props) {
  const { addToExpenses } = useMoneyMutations();
  const { id, name, lines } = calculation;
  const whole = expensesFrom(calculation, money.coming, money.expenses);
  const each = expensesFrom(
    calculation,
    money.coming,
    money.expenses,
    lines.map((line) => line.id),
  );
  const { isWhole, lineIds } = addedFrom(id, money.expenses);
  if (each.length === 0 && whole.length === 0) {
    if (!isWhole && lineIds.length === 0) return null;
    return (
      <p className="flex items-center gap-1.5 text-muted-foreground text-sm">
        <CheckIcon aria-hidden className="size-4" />
        {isNamed ? `“${name}” is in your expenses` : 'In your expenses'}
      </p>
    );
  }
  const add = (ids?: string[]) => addToExpenses.mutate({ id, lineIds: ids });
  const idsOf = (rows: typeof each) => rows.flatMap((row) => row.calculationLineId ?? []);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className={isNamed ? 'h-auto min-h-11 whitespace-normal py-2' : undefined}
            disabled={addToExpenses.isPending}
          />
        }
      >
        <PlusIcon />
        {isNamed ? `Add “${name}” to expenses` : 'Add to expenses'}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        {whole.length > 0 && (
          <DropdownMenuItem onClick={() => add()}>All as one expense</DropdownMenuItem>
        )}
        {each.length > 1 && (
          <DropdownMenuItem onClick={() => add(idsOf(each))}>
            {lineIds.length > 0 ? 'The other' : 'As'} {each.length} expenses
            {lineIds.length > 0 ? '' : ', one for each item'}
          </DropdownMenuItem>
        )}
        {(lines.length > 1 || whole.length === 0) && (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Only one item</DropdownMenuLabel>
            {each.map((row) => (
              <DropdownMenuItem key={row.calculationLineId} onClick={() => add(idsOf([row]))}>
                <span className="min-w-0 flex-1 truncate">{row.name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {formatNaira(row.qty * row.unitPriceKobo)}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
