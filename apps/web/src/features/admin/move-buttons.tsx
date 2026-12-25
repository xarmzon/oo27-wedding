import { Button } from '@oo27/ui/components/button';
import {
  ArrowDownIcon,
  ArrowDownToLineIcon,
  ArrowUpIcon,
  ArrowUpToLineIcon,
  type LucideIcon,
} from 'lucide-react';

type Props = {
  name: string;
  index: number;
  ids: string[];
  onMove: (ids: string[]) => void;
};

export function MoveButtons({ name, index, ids, onMove }: Props) {
  const last = ids.length - 1;
  const move = (to: number) => {
    const next = ids.toSpliced(index, 1);
    onMove(next.toSpliced(to, 0, ...ids.slice(index, index + 1)));
  };
  const button = (where: string, Icon: LucideIcon, to: number, isThere: boolean) => (
    <Button
      variant="ghost"
      size="icon"
      focusableWhenDisabled
      className="data-disabled:opacity-40"
      aria-label={`Move ${name} ${where}`}
      title={`Move ${where}`}
      disabled={isThere}
      onClick={() => move(to)}
    >
      <Icon />
    </Button>
  );
  // With two items, the plain arrows already reach both ends.
  const hasMiddle = ids.length > 2;
  return (
    <div className="flex">
      {hasMiddle && button('to the top', ArrowUpToLineIcon, 0, index === 0)}
      {button('up', ArrowUpIcon, index - 1, index === 0)}
      {button('down', ArrowDownIcon, index + 1, index === last)}
      {hasMiddle && button('to the bottom', ArrowDownToLineIcon, last, index === last)}
    </div>
  );
}
