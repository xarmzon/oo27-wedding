import { ToggleGroup, ToggleGroupItem } from '@oo27/ui/components/toggle-group';

type Props<Value extends string> = {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string; count?: number }[];
  onChange: (value: Value) => void;
};

export function FilterButtons<Value extends string>(props: Props<Value>) {
  return (
    <ToggleGroup
      aria-label={props.label}
      variant="outline"
      className="-mx-4 w-auto max-w-[100vw] overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0"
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
          className="bg-card aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {label} {count !== undefined && <span className="tabular-nums opacity-80">{count}</span>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
