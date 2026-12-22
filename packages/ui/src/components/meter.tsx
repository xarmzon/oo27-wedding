import { Meter as MeterPrimitive } from '@base-ui/react/meter';
import { cn } from 'cn';

type Props = Omit<MeterPrimitive.Root.Props, 'children'> & {
  label: string;
  /** What is used, in words. */
  text: string;
  barClassName?: string;
};

export function Meter({ label, text, barClassName, className, ...props }: Props) {
  return (
    <MeterPrimitive.Root
      data-slot="meter"
      className={cn('grid gap-2 text-sm', className)}
      aria-valuetext={text}
      {...props}
    >
      <div className="flex flex-wrap justify-between gap-x-4">
        <MeterPrimitive.Label className="font-medium">{label}</MeterPrimitive.Label>
        <span className="text-muted-foreground tabular-nums">{text}</span>
      </div>
      <MeterPrimitive.Track className="h-2 overflow-hidden rounded-full bg-secondary">
        <MeterPrimitive.Indicator className={cn('h-full rounded-full bg-primary', barClassName)} />
      </MeterPrimitive.Track>
    </MeterPrimitive.Root>
  );
}
