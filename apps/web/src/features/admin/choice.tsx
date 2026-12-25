import { Field, FieldLabel } from '@oo27/ui/components/field';
import { OptionSelect } from '@oo27/ui/components/option-select';
import { cn } from '@oo27/ui/lib/utils';
import { useId } from 'react';

type Props<Value extends string> = {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
  className?: string;
};

export function Choice<Value extends string>({ label, className, ...select }: Props<Value>) {
  const id = useId();
  return (
    <Field className={cn('w-full md:w-40', className)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <OptionSelect id={id} className="w-full" {...select} />
    </Field>
  );
}
