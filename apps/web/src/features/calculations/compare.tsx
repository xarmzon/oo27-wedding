import { addedFrom, compareCalculations } from '@oo27/core/calculations';
import { formatNaira } from '@oo27/core/money';
import {
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@oo27/ui/components/drawer';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@oo27/ui/components/table';
import type { ReactNode } from 'react';
import { Choice } from '../admin/choice.tsx';
import type { Money } from '../money/queries.ts';
import { AddMenu } from './add-menu.tsx';
import { adjustText, signedNaira } from './words.ts';

type Props = {
  ids: [string, string];
  money: Money;
  onChange: (ids: [string, string]) => void;
};

export function Compare({ ids, money, onChange }: Props) {
  const { calculations, coming } = money;
  const a = calculations.find(({ id }) => id === ids[0]);
  const b = calculations.find(({ id }) => id === ids[1]);
  if (!a || !b) return null;
  const { rows, sums, moreKobo } = compareCalculations(a, b, coming);
  const both = [a, b] as const;
  const inExpenses = both.filter(({ id }) => {
    const { isWhole, lineIds } = addedFrom(id, money.expenses);
    return isWhole || lineIds.length > 0;
  });
  const options = (other: string) =>
    calculations
      .filter(({ id }) => id !== other)
      .map(({ id, name }) => ({ value: id, label: name }));

  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Compare two options</DrawerTitle>
        <DrawerDescription>
          {moreKobo === 0
            ? 'Both cost the same.'
            : `${moreKobo > 0 ? a.name : b.name} costs ${formatNaira(Math.abs(moreKobo))} less.`}
        </DrawerDescription>
      </DrawerHeader>
      <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-4 overflow-y-auto p-4">
        {calculations.length > 2 && (
          <div className="grid grid-cols-1 gap-3">
            <Choice
              label="First"
              className="md:w-full"
              value={a.id}
              options={options(b.id)}
              onChange={(id) => onChange([id, b.id])}
            />
            <Choice
              label="Second"
              className="md:w-full"
              value={b.id}
              options={options(a.id)}
              onChange={(id) => onChange([a.id, id])}
            />
          </div>
        )}
        <div className="overflow-hidden rounded-2xl border bg-card">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                {both.map(({ id, name }) => (
                  <TableHead
                    key={id}
                    className="h-auto whitespace-normal break-words py-3 text-right"
                  >
                    {name}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ name, kobo }) => (
                <Row
                  key={name}
                  name={name}
                  cells={kobo.map((cost) => (cost === null ? 'None' : formatNaira(cost)))}
                />
              ))}
              {both.some(({ adjustBps }) => adjustBps !== 0) && (
                <Row
                  name="Extra or discount"
                  cells={both.map(({ adjustBps }, i) =>
                    adjustBps === 0 ? (
                      'None'
                    ) : (
                      <>
                        {signedNaira(sums[i]?.adjustKobo ?? 0)}
                        <span className="block text-muted-foreground text-xs">
                          {adjustText(adjustBps)}
                        </span>
                      </>
                    ),
                  )}
                />
              )}
            </TableBody>
            <TableFooter>
              <Row name="Total" cells={sums.map(({ totalKobo }) => formatNaira(totalKobo))} />
              {sums.some(({ eachKobo }) => eachKobo !== null) && (
                <Row
                  name="For each guest"
                  cells={sums.map(({ eachKobo, guests }) =>
                    eachKobo === null ? (
                      'None'
                    ) : (
                      <>
                        {formatNaira(eachKobo)}
                        <span className="block font-normal text-muted-foreground text-xs">
                          {guests.toLocaleString('en-GB')} {guests === 1 ? 'guest' : 'guests'}
                        </span>
                      </>
                    ),
                  )}
                />
              )}
            </TableFooter>
          </Table>
        </div>
      </div>
      <DrawerFooter className="border-t pt-4">
        {inExpenses.length === 1 && (
          <p className="text-muted-foreground text-sm">
            If you add the other one too, your budgets count both.
          </p>
        )}
        {both.map((calculation) => (
          <AddMenu key={calculation.id} calculation={calculation} money={money} isNamed />
        ))}
      </DrawerFooter>
    </>
  );
}

function Row({ name, cells }: { name: string; cells: readonly ReactNode[] }) {
  return (
    <TableRow>
      <TableHead scope="row" className="h-auto whitespace-normal break-words py-3">
        {name}
      </TableHead>
      {cells.map((cell, i) => (
        <TableCell key={i} className="text-right tabular-nums">
          {cell}
        </TableCell>
      ))}
    </TableRow>
  );
}
