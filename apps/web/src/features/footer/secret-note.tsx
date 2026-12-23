import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@oo27/ui/components/dialog';
import { Bouquet } from '../site/bouquet.tsx';
import { HeartBurst } from '../site/heart-burst.tsx';

type Props = { message: string; from: string; onClose: () => void };

export function SecretNote({ message, from, onClose }: Props) {
  const [, first = message, rest = ''] = message.match(/^(.+?[.!?])\s+(.+)$/s) ?? [];
  return (
    <Dialog defaultOpen onOpenChangeComplete={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="justify-items-center gap-3 rounded-[26px] bg-ivory px-6 pt-14 pb-8 text-center"
      >
        <Bouquet eager className="-top-9 -left-7 -z-10 w-28 fade-edges" />
        <HeartBurst />
        <DialogTitle className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
          You found our secret
        </DialogTitle>
        <DialogDescription render={<div />} className="grid gap-3">
          <p className="text-pretty font-bold text-plum text-xl leading-snug">{first}</p>
          {rest && <p className="text-pretty text-[15px] leading-normal">{rest}</p>}
        </DialogDescription>
        <p className="font-semibold text-[15px] text-plum-2">With love, {from}</p>
        <DialogClose className="mt-2 min-h-12 rounded-full bg-plum px-7 font-semibold text-base text-ivory outline-none hover:bg-plum/90 focus-visible:ring-3 focus-visible:ring-ring">
          Close
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
