import {
  ACTIVITY_PER_PAGE,
  type ActivitySearch,
  activitySearchSchema,
  areaOptions,
} from '@oo27/core/activity';
import { Button } from '@oo27/ui/components/button';
import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import { useSidebar } from '@oo27/ui/components/sidebar';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useState } from 'react';
import { Choice } from '../admin/choice.tsx';
import { ClearFilters } from '../admin/clear-filters.tsx';
import { Pages } from '../admin/pages.tsx';
import { ActivityList } from './activity-list.tsx';
import { EntryDetails } from './entry-details.tsx';
import { activityOptions, type Entry } from './queries.ts';

export function ActivityPage() {
  const search = activitySearchSchema.parse(useSearch({ from: '/admin/activity' }));
  const navigate = useNavigate({ from: '/admin/activity' });
  const { isMobile } = useSidebar();
  const { data } = useQuery(activityOptions(search));
  const [open, setOpen] = useState<Entry | null>(null);

  const change = (values: Partial<ActivitySearch>) =>
    navigate({ search: { ...search, page: undefined, ...values }, replace: true });
  const clear = () => change({ area: undefined, actor: undefined });
  const isFiltered = Boolean(search.area || search.actor);

  return (
    <div className="grid max-w-3xl gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <Choice
          label="Section"
          value={search.area ?? ''}
          options={[{ value: '', label: 'Everything' }, ...areaOptions]}
          onChange={(area) => change({ area: area || undefined })}
        />
        {data && (data.actors.length > 1 || search.actor) && (
          <Choice
            label="Person"
            value={search.actor ?? ''}
            options={[
              { value: '', label: 'Anyone' },
              ...data.actors.map((actor) => ({ value: actor, label: actor })),
            ]}
            onChange={(actor) => change({ actor: actor || undefined })}
          />
        )}
        {isFiltered && <ClearFilters onClick={clear} />}
      </div>
      {!data && <Skeleton className="h-96 rounded-2xl" />}
      {data?.rows.length === 0 && (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="max-w-md text-balance text-muted-foreground">
            {isFiltered || search.page > 1
              ? 'Nothing here matches what you chose.'
              : 'Nobody has changed anything yet. Every edit in the admin shows up here.'}
          </p>
          {(isFiltered || search.page > 1) && <Button onClick={clear}>Show everything</Button>}
        </div>
      )}
      {data && <ActivityList entries={data.rows} open={setOpen} />}
      <Pages
        page={search.page}
        last={Math.ceil((data?.total ?? 0) / ACTIVITY_PER_PAGE)}
        go={(page) => {
          change({ page });
          window.scrollTo({ top: 0 });
        }}
      />
      <Drawer
        open={open !== null}
        onOpenChange={(isOpen) => !isOpen && setOpen(null)}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>{open && <EntryDetails entry={open} />}</DrawerContent>
      </Drawer>
    </div>
  );
}
