import { formatPhone } from '@oo27/core/phone';
import { formatDay } from '@oo27/core/time';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@oo27/ui/components/alert-dialog';
import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { GuestForm } from './guest-form.tsx';
import { duplicatesOptions, type Guest, useGuestMutations } from './queries.ts';

export type GuestDialog =
  | { type: 'edit'; guest: Guest }
  | { type: 'merge'; guest: Guest }
  | { type: 'delete'; ids: string[]; name?: string };
export type OpenDialog = (dialog: GuestDialog) => void;

type Props = { dialog: GuestDialog | null; close: () => void; isMobile: boolean };

export function GuestDialogs({ dialog, close, isMobile }: Props) {
  const onOpenChange = (open: boolean) => {
    if (!open) close();
  };
  return (
    <>
      <Drawer
        open={dialog?.type === 'edit'}
        onOpenChange={onOpenChange}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>
          {dialog?.type === 'edit' && <GuestForm guest={dialog.guest} close={close} />}
        </DrawerContent>
      </Drawer>
      <AlertDialog
        open={dialog?.type === 'merge' || dialog?.type === 'delete'}
        onOpenChange={onOpenChange}
      >
        <AlertDialogContent>
          {dialog?.type === 'merge' && <MergeDuplicates guest={dialog.guest} close={close} />}
          {dialog?.type === 'delete' && <ConfirmDelete {...dialog} close={close} />}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ConfirmDelete({ ids, name, close }: { ids: string[]; name?: string; close: () => void }) {
  const { remove } = useGuestMutations();
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete {name ?? `${ids.length} guests`}?</AlertDialogTitle>
        <AlertDialogDescription>
          They leave the list and the head count. You can undo this for a few seconds.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          onClick={() => {
            remove.mutate(ids);
            close();
          }}
        >
          Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}

function MergeDuplicates({ guest, close }: { guest: Guest; close: () => void }) {
  const { merge } = useGuestMutations();
  const { data: matches, isError } = useQuery(duplicatesOptions(guest.id));
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Merge into one guest?</AlertDialogTitle>
        <AlertDialogDescription>
          We keep the newest sign-up and its number of people. Older ones only fill in a missing
          phone number, status or note. You can’t undo this.
        </AlertDialogDescription>
      </AlertDialogHeader>
      {isError && <p role="alert">The matches didn’t load. Close this and try again.</p>}
      {!matches && !isError && <Skeleton className="h-32" />}
      {matches && (
        <ul className="grid max-h-64 gap-2 overflow-y-auto">
          {matches.map((match, i) => (
            <li key={match.id} className="rounded-xl border p-3 text-sm">
              <p className="font-medium">
                {match.name} {i === 0 && <span className="text-plum-2">(kept)</span>}
              </p>
              <p className="text-muted-foreground">
                {match.partySize === 1 ? '1 person' : `${match.partySize} people`} from{' '}
                {match.fromCity} · {match.phoneE164 ? formatPhone(match.phoneE164) : 'No phone'} ·{' '}
                {formatDay(match.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction
          disabled={!matches || matches.length < 2}
          onClick={() => {
            if (matches) merge.mutate(matches.map(({ id }) => id));
            close();
          }}
        >
          Merge
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
