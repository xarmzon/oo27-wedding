import type { CardLink } from '@oo27/core/expenses';
import { SquareKanbanIcon } from 'lucide-react';

/** Which card on the board something belongs to. */
export const OnCard = ({ card }: { card: CardLink | null }) =>
  card && (
    <span className="flex items-start gap-1 text-muted-foreground text-xs">
      <SquareKanbanIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
      <span className="min-w-0 break-words">On the card “{card.title}”</span>
    </span>
  );
