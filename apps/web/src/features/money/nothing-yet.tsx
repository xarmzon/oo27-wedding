import { Button } from '@oo27/ui/components/button';
import type { OpenDialog } from './money-dialogs.tsx';

export function NothingYet({ open }: { open: OpenDialog }) {
  return (
    <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <p className="max-w-md text-balance text-muted-foreground">
        Nothing is planned yet. Add what you will buy or pay for, and see what it takes from your
        budgets.
      </p>
      <Button variant="outline" onClick={() => open({ type: 'expense' })}>
        Add the first expense
      </Button>
    </div>
  );
}
