import { Input } from '@oo27/ui/components/input';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof Input>, 'type' | 'value' | 'onChange'> & {
  value: number | null;
  onChange: (value: number) => void;
};

/** An empty box is NaN, which the form's schema refuses or turns into "none". */
export function NumberInput({ value, onChange, ...props }: Props) {
  return (
    <Input
      inputMode="decimal"
      {...props}
      type="number"
      value={value === null || Number.isNaN(value) ? '' : value}
      onChange={(event) => onChange(event.target.valueAsNumber)}
    />
  );
}
