import { type MoneySearch, moneySearchSchema, moneyTabs } from '@oo27/core/expenses';
import { Button } from '@oo27/ui/components/button';
import { useSidebar } from '@oo27/ui/components/sidebar';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@oo27/ui/components/tabs';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { PencilIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { BudgetsTab } from './budgets-tab.tsx';
import { ExpensesTab } from './expenses-tab.tsx';
import { type MoneyDialog, MoneyDialogs } from './money-dialogs.tsx';
import { OverviewTab } from './overview-tab.tsx';
import { moneyOptions } from './queries.ts';

const tabLabels = { overview: 'Overview', expenses: 'Expenses', budgets: 'Budgets' };

export function MoneyPage() {
  const { tab, ...search } = moneySearchSchema.parse(useSearch({ from: '/admin/money' }));
  const navigate = useNavigate({ from: '/admin/money' });
  const { isMobile } = useSidebar();
  const { data: money } = useQuery(moneyOptions());
  const [dialog, setDialog] = useState<MoneyDialog | null>(null);
  const go = (values: Partial<MoneySearch>) =>
    navigate({ search: { tab, ...search, page: undefined, ...values }, replace: true });

  const action = { className: 'w-full md:w-auto', disabled: !money };

  return (
    <Tabs value={tab} onValueChange={(chosen) => go({ tab: chosen })} className="gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList className="w-full md:w-fit">
          {moneyTabs.map((value) => (
            <TabsTrigger key={value} value={value} className="md:min-w-28">
              {tabLabels[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        {tab === 'budgets' ? (
          <Button {...action} onClick={() => setDialog({ type: 'budgets' })}>
            <PencilIcon />
            {money && Object.keys(money.budgets).length === 0 ? 'Set budgets' : 'Edit budgets'}
          </Button>
        ) : (
          <Button {...action} onClick={() => setDialog({ type: 'expense' })}>
            <PlusIcon />
            Add expense
          </Button>
        )}
      </div>
      {money ? (
        <>
          <TabsContent value="overview" className="text-base">
            <OverviewTab money={money} open={setDialog} />
          </TabsContent>
          <TabsContent value="expenses" className="text-base">
            <ExpensesTab
              money={money}
              search={search}
              onChange={go}
              open={setDialog}
              isMobile={isMobile}
            />
          </TabsContent>
          <TabsContent value="budgets" className="text-base">
            <BudgetsTab money={money} />
          </TabsContent>
          <MoneyDialogs
            dialog={dialog}
            money={money}
            open={setDialog}
            close={() => setDialog(null)}
            isMobile={isMobile}
          />
        </>
      ) : (
        <Skeleton className="h-96 rounded-2xl" />
      )}
    </Tabs>
  );
}
