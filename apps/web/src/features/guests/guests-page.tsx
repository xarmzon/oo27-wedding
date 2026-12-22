import { SIGNUPS_PER_PAGE, type SignupSearch, signupSearchSchema } from '@oo27/core/signups';
import { Button } from '@oo27/ui/components/button';
import { useSidebar } from '@oo27/ui/components/sidebar';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { RowSelectionState } from '@tanstack/react-table';
import { CopyIcon, DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { BulkActions } from './bulk-actions.tsx';
import { type GuestDialog, GuestDialogs } from './dialogs.tsx';
import { GuestCards } from './guest-cards.tsx';
import { GuestFilters } from './guest-filters.tsx';
import { GuestTable } from './guest-table.tsx';
import { guestListOptions } from './queries.ts';
import { copyWhatsappNumbers, downloadCsv } from './take-out.ts';

export function GuestsPage() {
  const search = signupSearchSchema.parse(useSearch({ from: '/admin/guests' }));
  const navigate = useNavigate({ from: '/admin/guests' });
  const { isMobile } = useSidebar();
  const { data } = useQuery(guestListOptions(search));
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [dialog, setDialog] = useState<GuestDialog | null>(null);
  const [text, setText] = useState(search.q ?? '');

  // Choosing guests and then filtering would leave hidden guests selected, so start again.
  const change = (values: Partial<SignupSearch>) => {
    setSelection({});
    navigate({ search: { ...search, page: undefined, ...values }, replace: true });
  };
  const clearFilters = () => {
    setText('');
    change({ q: undefined, city: undefined, status: undefined, whatsapp: undefined });
  };
  const selected = data?.rows.flatMap(({ id }) => (selection[id] ? id : [])) ?? [];
  const shared = { selection, onSelect: setSelection, open: setDialog };

  return (
    <div className="grid gap-4">
      <GuestFilters
        text={text}
        onText={setText}
        search={search}
        cities={data?.cities ?? []}
        onChange={change}
        isMobile={isMobile}
      />
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto" aria-live="polite">
          {data && <Totals guests={data.guests} people={data.people} />}
        </p>
        {data && data.guests > 0 && (
          <>
            <Button variant="outline" onClick={() => copyWhatsappNumbers({ search })}>
              <CopyIcon />
              Copy WhatsApp numbers
            </Button>
            <Button variant="outline" onClick={() => downloadCsv({ search })}>
              <DownloadIcon />
              Export
            </Button>
          </>
        )}
      </div>
      {selected.length > 0 && (
        <BulkActions
          ids={selected}
          search={search}
          clear={() => setSelection({})}
          open={setDialog}
        />
      )}
      {!data && <Skeleton className="h-96 rounded-2xl" />}
      {data?.rows.length === 0 && <Empty search={search} clear={clearFilters} />}
      {data &&
        data.rows.length > 0 &&
        (isMobile ? (
          <GuestCards guests={data.rows} {...shared} />
        ) : (
          <GuestTable guests={data.rows} search={search} onSort={change} {...shared} />
        ))}
      {data && data.guests > SIGNUPS_PER_PAGE && (
        <Pages page={search.page} guests={data.guests} go={(page) => change({ page })} />
      )}
      <GuestDialogs dialog={dialog} close={() => setDialog(null)} isMobile={isMobile} />
    </div>
  );
}

function Totals({ guests, people }: { guests: number; people: number }) {
  return (
    <>
      <strong>{guests}</strong> {guests === 1 ? 'sign-up' : 'sign-ups'} · <strong>{people}</strong>{' '}
      {people === 1 ? 'person' : 'people'}
    </>
  );
}

function Empty({ search, clear }: { search: SignupSearch; clear: () => void }) {
  const filtered = search.q || search.city || search.status || search.whatsapp || search.page > 1;
  return (
    <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <p className="max-w-md text-balance text-muted-foreground">
        {filtered
          ? 'No guests match what you’re looking for.'
          : 'Nobody has signed up yet. Guests show up here when they tap “Count me in” on the site.'}
      </p>
      {filtered && <Button onClick={clear}>Show everyone</Button>}
    </div>
  );
}

function Pages(props: { page: number; guests: number; go: (page: number) => void }) {
  const last = Math.ceil(props.guests / SIGNUPS_PER_PAGE);
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      <Button variant="outline" disabled={props.page <= 1} onClick={() => props.go(props.page - 1)}>
        Previous
      </Button>
      <p>
        Page {props.page} of {last}
      </p>
      <Button
        variant="outline"
        disabled={props.page >= last}
        onClick={() => props.go(props.page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
