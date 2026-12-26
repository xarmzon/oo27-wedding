import { ToggleGroup, ToggleGroupItem } from '@oo27/ui/components/toggle-group';
import { useEffect, useRef } from 'react';

type Props<Value extends string> = {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string; count?: number }[];
  onChange: (value: Value) => void;
};

export function FilterButtons<Value extends string>(props: Props<Value>) {
  const buttons = useRef<HTMLDivElement>(null);
  const { value } = props;
  // On a phone the chosen one can be off to the side.
  useEffect(() => {
    const chosen = buttons.current?.querySelector(`[data-value="${value}"]`);
    chosen?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [value]);

  return (
    <ToggleGroup
      ref={buttons}
      aria-label={props.label}
      variant="outline"
      className="-mx-4 w-auto max-w-[100vw] scroll-px-4 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0"
      value={[props.value]}
      onValueChange={([chosen]) => {
        const option = props.options.find(({ value }) => value === chosen);
        if (option) props.onChange(option.value);
      }}
    >
      {props.options.map(({ value, label, count }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          data-value={value}
          className="bg-card aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {label} {count !== undefined && <span className="tabular-nums opacity-80">{count}</span>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
