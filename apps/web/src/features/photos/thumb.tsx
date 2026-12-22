import { ImageIcon } from 'lucide-react';
import { Img } from './img.tsx';

type Props = { row: { imageKey: string | null; imageAlt: string } };

export const Thumb = ({ row: { imageKey, imageAlt } }: Props) =>
  imageKey ? (
    <Img
      photoKey={imageKey}
      alt={imageAlt}
      sizes="64px"
      className="size-16 shrink-0 rounded-xl bg-secondary object-cover"
    />
  ) : (
    <span className="grid size-16 shrink-0 place-items-center rounded-xl border border-dashed text-muted-foreground">
      <ImageIcon className="size-5" aria-hidden />
      <span className="sr-only">No photo yet</span>
    </span>
  );
