import { type AsoSearch, asoSearchSchema, asoTabs } from '@oo27/core/aso-ebi';
import { useSidebar } from '@oo27/ui/components/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@oo27/ui/components/tabs';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { OrdersTab } from './orders-tab.tsx';
import { PackagesTab } from './packages-tab.tsx';
import { SummaryTab } from './summary-tab.tsx';

const tabLabels = { orders: 'Orders', packages: 'Packages', summary: 'Summary' };

export function AsoEbiPage() {
  const { tab, ...search } = asoSearchSchema.parse(useSearch({ from: '/admin/aso-ebi' }));
  const navigate = useNavigate({ from: '/admin/aso-ebi' });
  const { isMobile } = useSidebar();
  const go = (values: Partial<AsoSearch>) =>
    navigate({ search: { tab, ...search, page: undefined, ...values }, replace: true });

  return (
    <Tabs value={tab} onValueChange={(chosen) => go({ tab: chosen })} className="gap-4">
      <TabsList className="w-full md:w-fit">
        {asoTabs.map((value) => (
          <TabsTrigger key={value} value={value} className="md:min-w-28">
            {tabLabels[value]}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="orders" className="text-base">
        <OrdersTab search={search} onChange={go} isMobile={isMobile} />
      </TabsContent>
      <TabsContent value="packages" className="text-base">
        <PackagesTab isMobile={isMobile} />
      </TabsContent>
      <TabsContent value="summary" className="text-base">
        <SummaryTab />
      </TabsContent>
    </Tabs>
  );
}
