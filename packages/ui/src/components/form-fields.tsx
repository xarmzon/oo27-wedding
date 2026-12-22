import { type Photo, photoUrl, UPLOADING } from '@oo27/core/photos';
import { Field as FormField, useSelector } from '@tanstack/react-form';
import { cn } from 'cn';
import { ImagePlusIcon, PlusIcon, XIcon } from 'lucide-react';
import * as React from 'react';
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

function PhotoError() {
  const errors = useFieldError();
  return errors && <FieldError errors={errors} />;
}

type PhotoFieldProps = {
  label: string;
  description?: string;
  /** Resolves to the stored photo's key. The message of an error it throws is shown as it is. */
  upload: (file: File) => Promise<string>;
};

/** Holds a `Photo`: the key of the stored file, and its description. */
export function PhotoField({ label, description, upload }: PhotoFieldProps) {
  const { name, form, state, handleChange } = useFieldContext<Photo>();
  const { key } = state.value;
  const [local, setLocal] = React.useState<string | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [isOver, setIsOver] = React.useState(false);
  const uploading = key === UPLOADING;
  const shown = local ?? (key && !uploading ? photoUrl(key, 480) : null);

  React.useEffect(() => () => URL.revokeObjectURL(local ?? ''), [local]);

  const setKey = (next: string) => handleChange((photo) => ({ ...photo, key: next }));
  const choose = async (file: File | undefined) => {
    if (!file || uploading) return;
    setProblem(null);
    setLocal(URL.createObjectURL(file));
    setKey(UPLOADING);
    try {
      setKey(await upload(file));
    } catch (error) {
      setKey(key);
      setLocal(null);
      setProblem(error instanceof Error ? error.message : 'That didn’t upload. Try again.');
    }
  };

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 font-medium text-sm">{label}</legend>
      {description && <FieldDescription>{description}</FieldDescription>}
      <label
        className={cn(
          'relative grid min-h-32 cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed bg-background text-center transition-colors hover:border-primary/50 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
          isOver && 'border-primary bg-secondary',
          uploading && 'cursor-wait',
        )}
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsOver(false);
          choose(event.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={shown ? `Replace ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
          disabled={uploading}
          onChange={(event) => {
            choose(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        {shown ? (
          <>
            <img
              src={shown}
              alt=""
              className={cn(
                'max-h-44 w-full object-contain md:max-h-64',
                uploading && 'opacity-50',
              )}
            />
            <span className="absolute bottom-2 rounded-full bg-card/95 px-3 py-1 font-medium text-sm shadow-sm">
              {uploading ? 'Uploading…' : 'Tap to replace'}
            </span>
          </>
        ) : (
          <span className="grid justify-items-center gap-1 p-6 text-sm">
            <ImagePlusIcon className="size-6 text-muted-foreground" aria-hidden />
            <span className="font-medium">Choose a photo</span>
            <span className="hidden text-muted-foreground md:block">or drop one here</span>
          </span>
        )}
      </label>
      <span className="sr-only" role="status">
        {uploading && 'Uploading the photo'}
      </span>
      {problem && <FieldError>{problem}</FieldError>}
      <FormField form={form} name={`${name}.key`}>
        {(field) => (
          <fieldContext.Provider value={field}>
            <PhotoError />
          </fieldContext.Provider>
        )}
      </FormField>
      {key && (
        <>
          <FormField form={form} name={`${name}.alt`}>
            {(field) => (
              <fieldContext.Provider value={field}>
                <TextField
                  label="Describe the photo"
                  required
                  description="For guests who can’t see it, such as “Sayo and Kayode laughing by a lake”."
                />
              </fieldContext.Provider>
            )}
          </FormField>
          {!uploading && (
            <Button
              variant="outline"
              className="w-fit"
              onClick={() => {
                setLocal(null);
                setKey('');
              }}
            >
              <XIcon />
              Remove photo
            </Button>
          )}
        </>
      )}
    </fieldset>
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
