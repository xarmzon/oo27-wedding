import type { SignupSearch } from '@oo27/core/signups';
import { Button } from '@oo27/ui/components/button';
import { Field, FieldLabel } from '@oo27/ui/components/field';
import { Input } from '@oo27/ui/components/input';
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
import { useEffect, useEffectEvent, useId } from 'react';
import { OptionSelect } from '../admin/option-select.tsx';
import { statusOptions } from './guest-status.tsx';

type Props = {
  search: SignupSearch;
  cities: string[];
  onChange: (change: Partial<SignupSearch>) => void;
};

const activeFilters = ({ city, status, whatsapp }: SignupSearch) =>
  [city, status, whatsapp].filter(Boolean).length;

type SearchText = { text: string; onText: (text: string) => void };

export function GuestFilters({
  isMobile,
  text,
  onText,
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
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ) : (
        <FilterFields {...props} />
      )}
    </div>
  );
}

function SearchBox({
  text,
  onText,
  searched,
  onSearch,
}: SearchText & { searched: string; onSearch: (q?: string) => void }) {
  const id = useId();
  const search = useEffectEvent(() => {
    if (text.trim() !== searched) onSearch(text.trim() || undefined);
  });
  useEffect(() => {
    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <Field className="min-w-0 flex-1 basis-40 md:max-w-64">
      <FieldLabel htmlFor={id}>Search</FieldLabel>
      <Input
        id={id}
        type="search"
        placeholder="Name or phone"
        value={text}
        onChange={(event) => onText(event.target.value)}
      />
    </Field>
  );
}

type ChoiceProps<Value extends string> = {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

function Choice<Value extends string>({ label, ...select }: ChoiceProps<Value>) {
  const id = useId();
  return (
    <Field className="w-full md:w-40">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <OptionSelect id={id} className="w-full" {...select} />
    </Field>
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
