import { formatNumberInput } from '@oo27/core/numbers';
import type * as React from 'react';
import { flushSync } from 'react-dom';
import { Input } from './input.tsx';

type Props = Omit<React.ComponentProps<typeof Input>, 'type' | 'value' | 'onChange'> & {
  value: string;
  onValueChange: (value: string) => void;
  decimals?: number;
};

const digits = (text: string) => text.replace(/[^\d.]/g, '').length;

export function NumberInput({ value, onValueChange, decimals = 0, ...props }: Props) {
  return (
    <Input
      autoComplete="off"
      {...props}
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      value={value}
      onChange={({ target }) => {
        const before = digits(target.value.slice(0, target.selectionStart ?? undefined));
        const text = formatNumberInput(target.value, decimals);
        flushSync(() => onValueChange(text));
        // Adding a comma would send the cursor to the end, so put it back after the same digit.
        let cursor = 0;
        while (cursor < text.length && digits(text.slice(0, cursor)) < before) cursor++;
        target.setSelectionRange(cursor, cursor);
      }}
    />
  );
}
