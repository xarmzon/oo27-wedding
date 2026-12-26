import type { Task } from '@oo27/core/board';
import { calculate } from '@oo27/core/calculations';
import { formatNaira } from '@oo27/core/money';
import { Button } from '@oo27/ui/components/button';
import {
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@oo27/ui/components/drawer';
import { Field, FieldLabel } from '@oo27/ui/components/field';
import { Input } from '@oo27/ui/components/input';
import { useId, useState } from 'react';
import { type Money, useMoneyMutations } from '../money/queries.ts';

/** The expenses and calculations that are on no card yet. */
export function LinkMoney({ task, money, close }: { task: Task; money: Money; close: () => void }) {
  const { linkToCard } = useMoneyMutations();
  const [text, setText] = useState('');
  const id = useId();
  const free = [
    ...money.expenses.map((expense) => ({
      kind: 'expense' as const,
      label: 'Expense',
      kobo: expense.totalKobo,
      ...expense,
    })),
    ...money.calculations.map((calculation) => ({
      kind: 'calculation' as const,
      label: 'Calculation',
      kobo: calculate(calculation, money.coming).totalKobo,
      ...calculation,
    })),
  ].filter(({ card }) => card === null);
  const found = free.filter(({ name }) => name.toLowerCase().includes(text.trim().toLowerCase()));
  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Choose what to put on the card</DrawerTitle>
        <DrawerDescription>{task.title}</DrawerDescription>
      </DrawerHeader>
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">
        {free.length > 0 && (
          <Field>
            <FieldLabel htmlFor={id}>Search</FieldLabel>
            <Input
              id={id}
              type="search"
              placeholder="Name"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
        )}
        {found.length === 0 ? (
          <p className="text-muted-foreground">
            {free.length === 0
              ? 'Every expense and calculation is on a card already.'
              : 'Nothing matches what you’re looking for.'}
          </p>
        ) : (
          <ul className="grid divide-y">
            {found.map(({ kind, id, name, label, kobo }) => (
              <li key={id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium">{name}</p>
                  <p className="text-muted-foreground text-sm">
                    {label} · {formatNaira(kobo)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  aria-label={`Add ${name} to the card (${label.toLowerCase()})`}
                  disabled={linkToCard.isPending}
                  onClick={() => linkToCard.mutate({ kind, id, taskId: task.id })}
                >
                  Add
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <DrawerFooter className="border-t pt-4">
        <Button onClick={close}>Back to the card</Button>
      </DrawerFooter>
    </>
  );
}
