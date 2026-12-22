import { Field as FormField, useSelector } from '@tanstack/react-form';
import { cn } from 'cn';
import { PlusIcon, XIcon } from 'lucide-react';
import type * as React from 'react';
import {
  fieldContext,
  useFieldContext,
  useFieldError,
  useFormContext,
} from '../hooks/form-context.ts';
import { Button } from './button.tsx';
import { Checkbox } from './checkbox.tsx';
import { Field, FieldDescription, FieldError, FieldLabel } from './field.tsx';
import { Input } from './input.tsx';
import { NumberInput } from './number-input.tsx';
import { OptionSelect } from './option-select.tsx';
import { Switch } from './switch.tsx';
import { Textarea } from './textarea.tsx';

type GroupProps = {
  label: string;
  /** Shows the asterisk. The schema decides what is really required. */
  required?: boolean;
  /** Help text, replaced by the error when there is one. */
  description?: string;
};

type Control<Props> = GroupProps &
  Omit<Props, 'id' | 'name' | 'value' | 'onChange' | 'onValueChange' | 'onBlur' | 'required'>;

function useControl({ required, description }: Pick<GroupProps, 'required' | 'description'>) {
  const field = useFieldContext<string>();
  const hasError = useFieldError() !== null;
  return {
    id: field.name,
    name: field.name,
    value: field.state.value,
    onBlur: field.handleBlur,
    'aria-invalid': hasError,
    'aria-required': required,
    'aria-describedby': hasError || description ? `${field.name}-note` : undefined,
  };
}

function FormFieldGroup({
  label,
  required,
  description,
  children,
}: GroupProps & { children: React.ReactNode }) {
  const { name } = useFieldContext();
  const errors = useFieldError();
  return (
    <Field data-invalid={errors !== null}>
      <FieldLabel htmlFor={name}>
        {label}
        {required && (
          <span aria-hidden className="-ml-1 text-destructive">
            *
          </span>
        )}
      </FieldLabel>
      {children}
      {errors ? (
        <FieldError id={`${name}-note`} errors={errors} />
      ) : (
        description && <FieldDescription id={`${name}-note`}>{description}</FieldDescription>
      )}
    </Field>
  );
}

export function TextField({
  label,
  required,
  description,
  ...props
}: Control<React.ComponentProps<typeof Input>>) {
  const group = { label, required, description };
  const { handleChange } = useFieldContext<string>();
  return (
    <FormFieldGroup {...group}>
      <Input
        {...props}
        {...useControl(group)}
        onChange={(event) => handleChange(event.target.value)}
      />
    </FormFieldGroup>
  );
}

/** The value is `2027-03-31`. */
export const DateField = (props: Omit<React.ComponentProps<typeof TextField>, 'type'>) => (
  <TextField {...props} type="date" />
);

export function TextareaField({
  label,
  required,
  description,
  ...props
}: Control<React.ComponentProps<typeof Textarea>>) {
  const group = { label, required, description };
  const { handleChange } = useFieldContext<string>();
  return (
    <FormFieldGroup {...group}>
      <Textarea
        {...props}
        {...useControl(group)}
        onChange={(event) => handleChange(event.target.value)}
      />
    </FormFieldGroup>
  );
}

export function NumberField({
  label,
  required,
  description,
  ...props
}: Control<React.ComponentProps<typeof NumberInput>>) {
  const group = { label, required, description };
  const { handleChange } = useFieldContext<string>();
  return (
    <FormFieldGroup {...group}>
      <NumberInput {...props} {...useControl(group)} onValueChange={handleChange} />
    </FormFieldGroup>
  );
}

export function MoneyField({
  label,
  required,
  description,
  className,
  ...props
}: Control<React.ComponentProps<typeof NumberInput>>) {
  const group = { label, required, description };
  const { handleChange } = useFieldContext<string>();
  return (
    <FormFieldGroup {...group}>
      <div className="relative">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground"
        >
          ₦
        </span>
        <NumberInput
          decimals={2}
          {...props}
          {...useControl(group)}
          className={cn('pl-8 tabular-nums', className)}
          onValueChange={handleChange}
        />
      </div>
    </FormFieldGroup>
  );
}

export function SelectField({
  label,
  required,
  description,
  options,
}: GroupProps & { options: readonly { value: string; label: string }[] }) {
  const group = { label, required, description };
  const { handleChange } = useFieldContext<string>();
  return (
    <FormFieldGroup {...group}>
      <OptionSelect
        {...useControl(group)}
        className="w-full"
        options={options}
        onChange={handleChange}
      />
    </FormFieldGroup>
  );
}

const isColour = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

function ColourField({ label, onRemove }: { label: string; onRemove: () => void }) {
  const { handleChange } = useFieldContext<string>();
  const control = useControl({});
  return (
    <FormFieldGroup label={label}>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`Pick ${label.toLowerCase()}`}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border bg-card p-1"
          value={isColour(control.value) ? control.value : '#ffffff'}
          onChange={(event) => handleChange(event.target.value.toUpperCase())}
        />
        <Input
          {...control}
          spellCheck={false}
          onChange={(event) => handleChange(event.target.value.trim())}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${label.toLowerCase()}`}
          onClick={onRemove}
        >
          <XIcon />
        </Button>
      </div>
    </FormFieldGroup>
  );
}

/** Needs `mode="array"` on its `<form.AppField>`. */
export function ColoursField({ label, max }: { label: string; max: number }) {
  const list = useFieldContext<string[]>();
  const errors = useFieldError();
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 font-medium text-sm">{label}</legend>
      {list.state.value.map((_, i) => (
        <FormField form={list.form} key={i} name={`${list.name}[${i}]`}>
          {(field) => (
            <fieldContext.Provider value={field}>
              <ColourField label={`Colour ${i + 1}`} onRemove={() => list.removeValue(i)} />
            </fieldContext.Provider>
          )}
        </FormField>
      ))}
      {list.state.value.length === 0 && errors && <FieldError errors={errors} />}
      {list.state.value.length < max && (
        <Button variant="outline" className="w-fit" onClick={() => list.pushValue('#D9A3BE')}>
          <PlusIcon />
          Add colour
        </Button>
      )}
    </fieldset>
  );
}

export function CheckboxField({ label }: { label: string }) {
  const field = useFieldContext<boolean>();
  return (
    <FieldLabel className="min-h-11 items-center has-data-checked:bg-transparent">
      <Checkbox checked={field.state.value} onCheckedChange={field.handleChange} />
      {label}
    </FieldLabel>
  );
}

export function SwitchField({ label }: { label: string }) {
  const field = useFieldContext<boolean>();
  return (
    <FieldLabel className="min-h-11 items-center justify-between has-data-checked:bg-transparent">
      {label}
      <Switch checked={field.state.value} onCheckedChange={field.handleChange} />
    </FieldLabel>
  );
}

/** Goes inside `<form.AppForm>`. A save that fails its checks moves to the first problem. */
export function Form(props: Omit<React.ComponentProps<'form'>, 'onSubmit' | 'noValidate'>) {
  const form = useFormContext();
  return (
    <form
      {...props}
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        const element = event.currentTarget;
        await form.handleSubmit();
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
    />
  );
}

export function SubmitButton({
  children,
  loadingText = 'Saving…',
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'type' | 'disabled'> & {
  loadingText?: string;
}) {
  const form = useFormContext();
  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);
  return (
    <Button {...props} type="submit" disabled={isSubmitting}>
      {isSubmitting ? loadingText : children}
    </Button>
  );
}
