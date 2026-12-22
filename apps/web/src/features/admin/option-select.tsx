import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@oo27/ui/components/select';
import type { ComponentProps } from 'react';

type Props<Value extends string> = {
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
} & Omit<ComponentProps<typeof SelectTrigger>, 'value' | 'onChange' | 'children'>;

export function OptionSelect<Value extends string>({
  value,
  options,
  onChange,
  ...trigger
}: Props<Value>) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(chosen) => {
        if (chosen !== null) onChange(chosen);
      }}
    >
      <SelectTrigger {...trigger}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
