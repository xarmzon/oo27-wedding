import type { SignupSearch } from '@oo27/core/signups';
import { Button } from '@oo27/ui/components/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@oo27/ui/components/sheet';
import { SlidersHorizontalIcon } from 'lucide-react';
import { Choice } from '../admin/choice.tsx';
import { ClearFilters } from '../admin/clear-filters.tsx';
import { SearchBox } from '../admin/search-box.tsx';
import { statusOptions } from './guest-status.tsx';

type Props = {
  search: SignupSearch;
  cities: string[];
  onChange: (change: Partial<SignupSearch>) => void;
};

const activeFilters = ({ city, status, whatsapp }: SignupSearch) =>
  [city, status, whatsapp].filter(Boolean).length;

type SearchText = { text: string; onText: (text: string) => void; onClear: () => void };

export function GuestFilters({
  isMobile,
  text,
  onText,
  onClear,
  ...props
}: Props & SearchText & { isMobile: boolean }) {
  const count = activeFilters(props.search);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <SearchBox
        text={text}
        onText={onText}
        searched={props.search.q ?? ''}
        onSearch={(q) => props.onChange({ q })}
      />
      {isMobile ? (
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>
            <SlidersHorizontalIcon />
            {count ? `Filters (${count})` : 'Filters'}
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl">
            <SheetHeader>
              <SheetTitle>Filter and sort</SheetTitle>
              <SheetDescription>The list changes as you choose.</SheetDescription>
            </SheetHeader>
            <div className="grid gap-4 px-4">
              <FilterFields {...props} />
              <SortField {...props} />
            </div>
            <SheetFooter>
              <SheetClose render={<Button />}>Show guests</SheetClose>
              {count > 0 && <ClearFilters onClick={onClear} />}
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ) : (
        <FilterFields {...props} />
      )}
      {(count > 0 || props.search.q) && <ClearFilters onClick={onClear} />}
    </div>
  );
}

function FilterFields({ search, cities, onChange }: Props) {
  // A city from an old link may have no guests left. Keep it visible so it can be cleared.
  const allCities =
    search.city && !cities.includes(search.city) ? [search.city, ...cities] : cities;
  return (
    <>
      <Choice
        label="Coming from"
        value={search.city ?? ''}
        options={[
          { value: '', label: 'Anywhere' },
          ...allCities.map((city) => ({ value: city, label: city })),
        ]}
        onChange={(city) => onChange({ city: city || undefined })}
      />
      <Choice
        label="Status"
        value={search.status ?? ''}
        options={[{ value: '', label: 'Any status' }, ...statusOptions]}
        onChange={(status) => onChange({ status: status || undefined })}
      />
      <Choice
        label="WhatsApp updates"
        value={search.whatsapp ?? ''}
        options={[
          { value: '', label: 'Yes or no' },
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ]}
        onChange={(whatsapp) => onChange({ whatsapp: whatsapp || undefined })}
      />
    </>
  );
}

const sorts = [
  { label: 'Newest first', sort: 'date', dir: 'desc' },
  { label: 'Oldest first', sort: 'date', dir: 'asc' },
  { label: 'Name, A to Z', sort: 'name', dir: 'asc' },
  { label: 'Name, Z to A', sort: 'name', dir: 'desc' },
  { label: 'Biggest party first', sort: 'party', dir: 'desc' },
  { label: 'Smallest party first', sort: 'party', dir: 'asc' },
] as const;

function SortField({ search, onChange }: Props) {
  return (
    <Choice
      label="Sort by"
      value={`${search.sort} ${search.dir}`}
      options={sorts.map(({ label, sort, dir }) => ({ value: `${sort} ${dir}` as const, label }))}
      onChange={(value) => {
        const chosen = sorts.find(({ sort, dir }) => `${sort} ${dir}` === value);
        if (chosen) onChange({ sort: chosen.sort, dir: chosen.dir });
      }}
    />
  );
}
