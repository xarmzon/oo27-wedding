import type { Calculation } from '@oo27/core/calculations';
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
import { Button } from '@oo27/ui/components/button';
import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import { useSidebar } from '@oo27/ui/components/sidebar';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { ColumnsIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { moneyOptions, useMoneyMutations } from '../money/queries.ts';
import { CalculationCard } from './calculation-card.tsx';
import { CalculationForm } from './calculation-form.tsx';
import { Compare } from './compare.tsx';

export type CalculationDialog =
  | { type: 'form'; calculation?: Calculation; isCopy?: boolean }
  | { type: 'compare'; ids: [string, string] }
  | { type: 'delete'; calculation: Calculation };

export function CalculationsPage() {
  const { isMobile } = useSidebar();
  const { data: money } = useQuery(moneyOptions());
  const { removeCalculation } = useMoneyMutations();
  const [dialog, setDialog] = useState<CalculationDialog | null>(null);
  const close = () => setDialog(null);
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) close();
  };

  if (!money) return <Skeleton className="h-96 rounded-2xl" />;
  const { calculations } = money;
  const [first, second] = calculations;
  const question = dialog?.type === 'delete' ? dialog.calculation : undefined;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-muted-foreground">
          Work out what something would cost before you decide. Nothing here counts as spending
          until you add it to your expenses.
        </p>
        {first && (
          <div className="flex w-full gap-2 md:w-auto">
            {second && (
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDialog({ type: 'compare', ids: [first.id, second.id] })}
              >
                <ColumnsIcon />
                Compare
              </Button>
            )}
            <Button className="flex-1" onClick={() => setDialog({ type: 'form' })}>
              <PlusIcon />
              Add calculation
            </Button>
          </div>
        )}
      </div>
      {first ? (
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {calculations.map((calculation) => (
            <li key={calculation.id}>
              <CalculationCard calculation={calculation} money={money} open={setDialog} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="max-w-md text-balance text-muted-foreground">
            No calculations yet. Try one: what would food for all your guests cost?
          </p>
          <Button onClick={() => setDialog({ type: 'form' })}>Add the first calculation</Button>
        </div>
      )}

      <Drawer
        open={dialog !== null && !question}
        onOpenChange={onOpenChange}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>
          {dialog?.type === 'form' && (
            <CalculationForm
              calculation={dialog.calculation}
              isCopy={dialog.isCopy}
              money={money}
              close={close}
              compare={(ids) => setDialog({ type: 'compare', ids })}
            />
          )}
          {dialog?.type === 'compare' && (
            <Compare
              ids={dialog.ids}
              money={money}
              onChange={(ids) => setDialog({ type: 'compare', ids })}
            />
          )}
        </DrawerContent>
      </Drawer>
      <AlertDialog open={question !== undefined} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          {question && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {question.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  What you already added to your expenses stays there. You can undo this for a few
                  seconds.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep calculation</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    removeCalculation.mutate(question.id);
                    close();
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
