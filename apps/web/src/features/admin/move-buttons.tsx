import { Button } from '@oo27/ui/components/button';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';

type Props = {
  name: string;
  index: number;
  ids: string[];
  onMove: (ids: string[]) => void;
};

export function MoveButtons({ name, index, ids, onMove }: Props) {
  const move = (to: number) => {
    const next = ids.toSpliced(index, 1);
    onMove(next.toSpliced(to, 0, ...ids.slice(index, index + 1)));
  };
  const button = {
    variant: 'ghost',
    size: 'icon',
    focusableWhenDisabled: true,
    className: 'data-disabled:opacity-40',
  } as const;
  return (
    <>
      <Button
        {...button}
        aria-label={`Move ${name} up`}
        disabled={index === 0}
        onClick={() => move(index - 1)}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        {...button}
        aria-label={`Move ${name} down`}
        disabled={index === ids.length - 1}
        onClick={() => move(index + 1)}
      >
        <ArrowDownIcon />
      </Button>
    </>
  );
}
