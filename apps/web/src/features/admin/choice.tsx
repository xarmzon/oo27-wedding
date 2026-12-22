import { Field, FieldLabel } from '@oo27/ui/components/field';
import { useId } from 'react';
import { OptionSelect } from './option-select.tsx';

type Props<Value extends string> = {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

export function Choice<Value extends string>({ label, ...select }: Props<Value>) {
  const id = useId();
  return (
    <Field className="w-full md:w-40">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <OptionSelect id={id} className="w-full" {...select} />
    </Field>
  );
}
