import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@oo27/ui/components/dialog';
import { Img } from '../photos/img.tsx';
import type { Memory } from './vault.tsx';

export const MemoryPhoto = ({ memory, onClose }: { memory: Memory; onClose: () => void }) => (
  <Dialog defaultOpen onOpenChangeComplete={(isOpen) => !isOpen && onClose()}>
    <DialogContent
      showCloseButton={false}
      className="max-h-[calc(100svh-2rem)] justify-items-center gap-2 overflow-y-auto rounded-3xl bg-ivory p-3 pb-5 text-center sm:max-w-lg"
    >
      {memory.imageKey && (
        <Img
          photoKey={memory.imageKey}
          alt={memory.imageAlt || memory.title}
          sizes="(min-width: 640px) 488px, 92vw"
          loading="eager"
          className="h-[58svh] w-full rounded-2xl bg-onion-50 object-contain"
        />
      )}
      <DialogTitle className="mt-2 text-balance font-bold text-plum text-xl leading-tight">
        {memory.title}
      </DialogTitle>
      <DialogDescription className="text-pretty text-[15px]">{memory.text}</DialogDescription>
      <DialogClose className="mt-2 min-h-12 rounded-full bg-plum px-7 font-semibold text-base text-ivory outline-none hover:bg-plum/90 focus-visible:ring-3 focus-visible:ring-ring">
        Close
      </DialogClose>
    </DialogContent>
  </Dialog>
);
