import { Field, FieldDescription, FieldError, FieldLabel } from '@oo27/ui/components/field';
import type { AnyFieldApi } from '@tanstack/react-form';
import { type ReactNode, useId } from 'react';

export function FormField(props: {
  field: AnyFieldApi;
  label: string;
  hint?: string;
  children: (control: {
    id: string;
    name: string;
    onBlur: () => void;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const { errors } = props.field.state.meta;
  const invalid = errors.length > 0;
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{props.label}</FieldLabel>
      {props.children({
        id,
        name: props.field.name,
        onBlur: props.field.handleBlur,
        'aria-invalid': invalid,
        'aria-describedby':
          [props.hint && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(' ') ||
          undefined,
      })}
      {props.hint && <FieldDescription id={`${id}-hint`}>{props.hint}</FieldDescription>}
      {invalid && <FieldError id={`${id}-error`} errors={errors} />}
    </Field>
  );
}
