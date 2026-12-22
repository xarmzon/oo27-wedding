import type { SignupSearch } from '@oo27/core/signups';
import { Button } from '@oo27/ui/components/button';
import { OptionSelect } from '@oo27/ui/components/option-select';
import { CopyIcon, DownloadIcon, Trash2Icon, XIcon } from 'lucide-react';
import type { OpenDialog } from './dialogs.tsx';
import { statusOptions } from './guest-status.tsx';
import { useGuestMutations } from './queries.ts';
import { copyWhatsappNumbers, downloadCsv } from './take-out.ts';

type Props = { ids: string[]; search: SignupSearch; clear: () => void; open: OpenDialog };

export function BulkActions({ ids, search, clear, open }: Props) {
  const { setStatus } = useGuestMutations();
  return (
    <section
      aria-label="Selected guests"
      className="sticky top-18 z-10 flex flex-wrap items-center gap-2 rounded-2xl border bg-secondary p-2"
    >
      <p className="flex-1 whitespace-nowrap px-2 font-medium" aria-live="polite">
        {ids.length} selected
      </p>
      <OptionSelect
        aria-label="Set status"
        className="bg-card"
        value=""
        options={[{ value: '', label: 'Set status…' }, ...statusOptions]}
        onChange={(status) => {
          if (status) setStatus.mutate({ ids, status });
        }}
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Copy WhatsApp numbers of selected guests"
        onClick={() => copyWhatsappNumbers({ search, ids })}
      >
        <CopyIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Export selected guests"
        onClick={() => downloadCsv({ search, ids })}
      >
        <DownloadIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete selected guests"
        onClick={() => open({ type: 'delete', ids })}
      >
        <Trash2Icon />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Clear selection" onClick={clear}>
        <XIcon />
      </Button>
    </section>
  );
}
