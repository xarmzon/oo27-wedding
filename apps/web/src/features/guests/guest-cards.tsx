import { formatPhone, whatsappUrl } from '@oo27/core/phone';
import { formatDay } from '@oo27/core/time';
import { Checkbox } from '@oo27/ui/components/checkbox';
import type { RowSelectionState } from '@tanstack/react-table';
import type { Dispatch, SetStateAction } from 'react';
import type { OpenDialog } from './dialogs.tsx';
import { GuestMenu } from './guest-menu.tsx';
import { DuplicateBadge, StatusBadge } from './guest-status.tsx';
import type { Guest } from './queries.ts';

type Props = {
  guests: Guest[];
  selection: RowSelectionState;
  onSelect: Dispatch<SetStateAction<RowSelectionState>>;
  open: OpenDialog;
};

export function GuestCards({ guests, selection, onSelect, open }: Props) {
  return (
    <ul className="grid gap-3">
      {guests.map((guest) => (
        <li key={guest.id} className="flex gap-1 rounded-2xl border bg-card p-2">
          {/* biome-ignore lint/a11y/noLabelWithoutControl: the checkbox inside has its own name. */}
          <label className="grid size-11 shrink-0 place-items-center">
            <Checkbox
              aria-label={`Select ${guest.name}`}
              checked={selection[guest.id] ?? false}
              onCheckedChange={(checked) =>
                onSelect(({ [guest.id]: _, ...others }) =>
                  checked ? { ...others, [guest.id]: true } : others,
                )
              }
            />
          </label>
          <div className="grid min-w-0 flex-1 gap-1 py-2">
            <h2 className="break-words font-semibold">{guest.name}</h2>
            <p className="text-muted-foreground text-sm">
              {guest.partySize === 1 ? '1 person' : `${guest.partySize} people`} from{' '}
              {guest.fromCity} · {formatDay(guest.createdAt)}
            </p>
            {guest.phoneE164 && (
              <a
                href={whatsappUrl(guest.phoneE164)}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 w-fit items-center text-plum-2 underline underline-offset-4"
              >
                {formatPhone(guest.phoneE164)}
              </a>
            )}
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={guest.status} />
              {guest.hasDuplicate && <DuplicateBadge />}
            </div>
            {guest.adminNote && (
              <p className="line-clamp-2 text-muted-foreground text-sm">{guest.adminNote}</p>
            )}
          </div>
          <GuestMenu guest={guest} open={open} />
        </li>
      ))}
    </ul>
  );
}
