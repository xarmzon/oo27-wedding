import type { ModerationStatus } from '@oo27/core/enums';
import { REVIEWS_PER_PAGE, type ReviewKind, type ReviewSearch } from '@oo27/core/moderation';
import { Badge } from '@oo27/ui/components/badge';
import { Button } from '@oo27/ui/components/button';
import { Checkbox } from '@oo27/ui/components/checkbox';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { CheckIcon, EyeOffIcon, FlagIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { FilterButtons } from '../admin/filter-buttons.tsx';
import { Pages } from '../admin/pages.tsx';
import { type Counts, countOf, useSetStatus } from './queries.ts';

export type ReviewProps = {
  search: ReviewSearch;
  onChange: (change: Partial<ReviewSearch>) => void;
  counts: Counts[ReviewKind] | undefined;
};

type Item = { id: string; flagged: boolean };

type Props<Row extends Item> = ReviewProps & {
  kind: ReviewKind;
  items: Row[] | undefined;
  /** What a screen reader calls one item, such as “the wish from Tolu”. */
  nameOf: (item: Row) => string;
  children: (item: Row) => ReactNode;
  itemActions?: (item: Row) => ReactNode;
  bulkActions?: (chosen: Row[], clear: () => void) => ReactNode;
};

const empty: Record<ModerationStatus, string> = {
  pending: 'All caught up. New ones wait here for you.',
  approved: 'Nothing is on the site yet. What you approve shows up here.',
  hidden: 'Nothing is hidden.',
};

export function ReviewList<Row extends Item>({ search, onChange, counts, ...props }: Props<Row>) {
  const { status, page } = search;
  return (
    <div className="grid gap-4">
      <FilterButtons
        label="Status"
        value={status}
        options={[
          { value: 'pending', label: 'Waiting', count: counts?.pending },
          { value: 'approved', label: 'Approved', count: counts?.approved },
          { value: 'hidden', label: 'Hidden', count: counts?.hidden },
        ]}
        onChange={(chosen) => onChange({ status: chosen })}
      />
      {!props.items && <Skeleton className="h-96 rounded-2xl" />}
      {props.items?.length === 0 && (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="max-w-md text-balance text-muted-foreground">
            {page > 1 ? 'Nothing is left on this page.' : empty[status]}
          </p>
          {page > 1 && <Button onClick={() => onChange({ page: 1 })}>Go to the first page</Button>}
        </div>
      )}
      {props.items && props.items.length > 0 && (
        <Items key={`${status}-${page}`} {...props} items={props.items} status={status} />
      )}
      <Pages
        page={page}
        last={Math.ceil((counts?.[status] ?? 0) / REVIEWS_PER_PAGE)}
        go={(next) => onChange({ page: next })}
      />
    </div>
  );
}

type ItemsProps<Row extends Item> = Omit<Props<Row>, keyof ReviewProps | 'items'> & {
  items: Row[];
  status: ModerationStatus;
};

function Items<Row extends Item>(props: ItemsProps<Row>) {
  const { kind, items, status, nameOf } = props;
  const setStatus = useSetStatus(kind);
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(new Set());
  const chosen = items.filter(({ id }) => chosenIds.has(id));
  const clear = () => setChosenIds(new Set());

  const move = (rows: Row[], to: ModerationStatus) => {
    setStatus.mutate({ ids: rows.map(({ id }) => id), from: status, status: to });
    clear();
  };
  const buttons = (rows: Row[], label = (action: string) => action) => (
    <>
      {status !== 'approved' && (
        <Button
          variant="outline"
          aria-label={label('Approve')}
          onClick={() => move(rows, 'approved')}
        >
          <CheckIcon />
          Approve
        </Button>
      )}
      {status !== 'hidden' && (
        <Button variant="ghost" aria-label={label('Hide')} onClick={() => move(rows, 'hidden')}>
          <EyeOffIcon />
          Hide
        </Button>
      )}
    </>
  );

  return (
    <>
      <div className="sticky top-16 z-[5] -mx-4 flex min-h-14 flex-wrap items-center gap-x-2 border-b bg-background px-4 py-1.5 md:-mx-6 md:px-6">
        {/* biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Checkbox is the control */}
        <label className="mr-auto flex min-h-11 items-center gap-3">
          <Checkbox
            checked={chosen.length === items.length}
            indeterminate={chosen.length > 0 && chosen.length < items.length}
            onCheckedChange={(all) => setChosenIds(new Set(all ? items.map(({ id }) => id) : []))}
          />
          <span aria-live="polite">
            {chosen.length > 0 ? `${countOf(kind, chosen.length)} selected` : 'Select all'}
          </span>
        </label>
        {chosen.length > 0 && (
          <div className="flex flex-wrap">
            {props.bulkActions?.(chosen, clear)}
            {buttons(chosen, (action) => `${action} ${countOf(kind, chosen.length)}`)}
          </div>
        )}
      </div>
      <ul className="grid gap-3 lg:grid-cols-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-2 rounded-2xl border bg-card p-4 has-data-checked:border-primary"
          >
            <div className="flex flex-1 items-start gap-1">
              {/* biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Checkbox is the control */}
              <label className="-mt-2.5 -ml-3.5 grid size-11 shrink-0 place-items-center">
                <Checkbox
                  aria-label={`Select ${nameOf(item)}`}
                  checked={chosenIds.has(item.id)}
                  onCheckedChange={(checked) => {
                    const next = new Set(chosenIds);
                    if (checked) next.add(item.id);
                    else next.delete(item.id);
                    setChosenIds(next);
                  }}
                />
              </label>
              <div className="grid min-w-0 flex-1 gap-1">
                {props.children(item)}
                {item.flagged && (
                  <Badge variant="destructive" className="mt-1">
                    <FlagIcon />
                    Has a banned word
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-1">
              {props.itemActions?.(item)}
              {buttons([item], (action) => `${action} ${nameOf(item)}`)}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
