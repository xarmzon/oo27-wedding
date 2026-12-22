import { signupStatuses } from '@oo27/core/enums';
import { whatsappUrl } from '@oo27/core/phone';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { EllipsisIcon, MergeIcon, MessageCircleIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import type { OpenDialog } from './dialogs.tsx';
import { statusLabels } from './guest-status.tsx';
import { type Guest, useGuestMutations } from './queries.ts';

export function GuestMenu({ guest, open }: { guest: Guest; open: OpenDialog }) {
  const { setStatus } = useGuestMutations();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Actions for ${guest.name}`} />}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => open({ type: 'edit', guest })}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        {guest.phoneE164 && (
          <DropdownMenuItem
            render={
              <a
                href={whatsappUrl(guest.phoneE164)}
                target="_blank"
                rel="noreferrer"
                aria-label="Message on WhatsApp"
              />
            }
          >
            <MessageCircleIcon />
            Message on WhatsApp
          </DropdownMenuItem>
        )}
        {guest.hasDuplicate && (
          <DropdownMenuItem onClick={() => open({ type: 'merge', guest })}>
            <MergeIcon />
            Merge duplicates
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Status</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={guest.status}
            onValueChange={(status) => setStatus.mutate({ ids: [guest.id], status })}
          >
            {signupStatuses.map((status) => (
              <DropdownMenuRadioItem key={status} value={status} closeOnClick>
                {statusLabels[status]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => open({ type: 'delete', ids: [guest.id], name: guest.name })}
        >
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
