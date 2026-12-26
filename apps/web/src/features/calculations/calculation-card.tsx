import { addedFrom, type Calculation, calculate } from '@oo27/core/calculations';
import { budgetsAfter, categoryLabels, sideLabels } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { Badge } from '@oo27/ui/components/badge';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { CopyIcon, EllipsisIcon, PencilIcon, Trash2Icon, TriangleAlertIcon } from 'lucide-react';
import { OnCard } from '../money/on-card.tsx';
import type { Money } from '../money/queries.ts';
import { AddMenu } from './add-menu.tsx';
import type { CalculationDialog } from './calculations-page.tsx';
import { adjustText, eachText, signedNaira } from './words.ts';

type Props = {
  calculation: Calculation;
  money: Money;
  open: (dialog: CalculationDialog) => void;
};

export function CalculationCard({ calculation, money, open }: Props) {
  const { id, name, side, category, adjustBps, note } = calculation;
  const sum = calculate(calculation, money.coming);
  const each = eachText(sum, calculation);
  const added = addedFrom(id, money.expenses);
  const hasAdded = added.isWhole || added.lineIds.length > 0;
  // The last one is the closest: the category before the whole wedding.
  const over = hasAdded
    ? undefined
    : budgetsAfter(money.expenses, money.budgets, {
        side,
        category,
        totalKobo: sum.totalKobo,
      }).findLast(({ leftKobo }) => leftKobo < 0);

  return (
    <article className="grid gap-4 rounded-2xl border bg-card p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="break-words font-semibold">{name}</h2>
          <p className="text-muted-foreground text-sm">
            {[sideLabels[side], category && categoryLabels[category]].filter(Boolean).join(' · ')}
          </p>
          <OnCard card={calculation.card} />
        </div>
        <p className="font-semibold text-xl tabular-nums">{formatNaira(sum.totalKobo)}</p>
      </div>
      {each && <p className="text-muted-foreground text-sm">{each}</p>}
      <ul className="grid gap-2 border-t pt-3 text-sm">
        {sum.lines.map((line) => (
          <li key={line.id} className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="break-words">
                {line.name}{' '}
                {added.lineIds.includes(line.id) && <Badge variant="secondary">In expenses</Badge>}
              </p>
              <p className="text-muted-foreground text-xs">
                {line.totalQty.toLocaleString('en-GB')} × {formatNaira(line.unitPriceKobo)}
              </p>
            </div>
            <span className="tabular-nums">{formatNaira(line.totalKobo)}</span>
          </li>
        ))}
        {adjustBps !== 0 && (
          <li className="flex justify-between gap-4">
            {adjustText(adjustBps)}
            <span className="tabular-nums">{signedNaira(sum.adjustKobo)}</span>
          </li>
        )}
      </ul>
      {over && (
        <p className="flex gap-1.5 font-semibold text-destructive text-sm">
          <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {formatNaira(-over.leftKobo)} over the budget for {over.label.replace(/^The/, 'the')}, if
          you add it
        </p>
      )}
      {note && <p className="whitespace-pre-line text-muted-foreground text-sm">{note}</p>}
      <div className="flex items-center gap-2">
        <AddMenu calculation={calculation} money={money} />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto"
                aria-label={`Actions for ${name}`}
              />
            }
          >
            <EllipsisIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onClick={() => open({ type: 'form', calculation })}>
              <PencilIcon />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => open({ type: 'form', calculation, isCopy: true })}>
              <CopyIcon />
              Copy to compare
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => open({ type: 'delete', calculation })}
            >
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}
