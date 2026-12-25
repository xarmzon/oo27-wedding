import { photoUrl } from '@oo27/core/photo-url';
import { type Photo, UPLOADING } from '@oo27/core/photos';
import { Field as FormField, useSelector } from '@tanstack/react-form';
import { cn } from 'cn';
import { ImagePlusIcon, MinusIcon, PlusIcon, XIcon } from 'lucide-react';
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
import { RadioCard, RadioChip, RadioGroup, RadioGroupItem } from './radio-group.tsx';
import { Switch } from './switch.tsx';
import { Textarea } from './textarea.tsx';

type GroupProps = {
  label: string;
  /** Shows the asterisk. The schema decides what is really required. */
  required?: boolean;
  /** Help text, replaced by the error when there is one. */
  description?: string;
  /** Beside the label, such as an `InfoTip`. */
  aside?: React.ReactNode;
};

type Control<Props> = GroupProps &
  Omit<Props, 'id' | 'name' | 'value' | 'onChange' | 'onValueChange' | 'onBlur' | 'required'>;

/** Two forms on one page can both have a `name` field. */
const FormId = React.createContext('');
const useFieldId = () => `${React.useContext(FormId)}${useFieldContext().name}`;

function useControl({ required, description }: Pick<GroupProps, 'required' | 'description'>) {
  const field = useFieldContext<string>();
  const id = useFieldId();
  const hasError = useFieldError() !== null;
  return {
    id,
    name: field.name,
    value: field.state.value,
    onBlur: field.handleBlur,
    'aria-invalid': hasError,
    'aria-required': required,
    'aria-describedby': hasError || description ? `${id}-note` : undefined,
  };
}

function FormFieldGroup({
  label,
  required,
  description,
  aside,
  children,
}: GroupProps & { children: React.ReactNode }) {
  const id = useFieldId();
  const errors = useFieldError();
  return (
    <Field data-invalid={errors !== null}>
      <div className="flex items-center">
        <FieldLabel id={`${id}-label`} htmlFor={id}>
          {label}
          {required && (
            <span aria-hidden className="-ml-1 text-destructive">
              *
            </span>
          )}
        </FieldLabel>
        {aside}
      </div>
      {children}
      {errors ? (
        <FieldError id={`${id}-note`} errors={errors} />
      ) : (
        description && <FieldDescription id={`${id}-note`}>{description}</FieldDescription>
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
  aside,
  className,
  ...props
}: Control<React.ComponentProps<typeof NumberInput>>) {
  const group = { label, required, description, aside };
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

type ChipsFieldProps = GroupProps & {
  options: readonly (string | { value: string; label: string })[];
  className?: string;
};

/** One choice from a few short ones, all in view. */
export function ChipsField({ options, className, ...group }: ChipsFieldProps) {
  const { handleChange } = useFieldContext<string>();
  const control = useControl(group);
  return (
    <FormFieldGroup {...group}>
      <RadioGroup
        {...control}
        aria-labelledby={`${control.id}-label`}
        className={cn('flex flex-wrap', className)}
        onValueChange={(value) => handleChange(String(value))}
      >
        {options.map((option) => {
          const { value, label } =
            typeof option === 'string' ? { value: option, label: option } : option;
          return (
            <RadioChip key={value} value={value}>
              {label}
            </RadioChip>
          );
        })}
      </RadioGroup>
    </FormFieldGroup>
  );
}

type CardOption = {
  value: string;
  title: string;
  description: string;
  /** Such as a price. */
  detail: string;
  media?: React.ReactNode;
  /** Why it can't be chosen. */
  unavailable?: string | false;
};

/** One choice from a few that each need explaining. */
export function CardsField({
  options,
  className,
  ...group
}: GroupProps & { options: readonly CardOption[]; className?: string }) {
  const { handleChange } = useFieldContext<string>();
  const control = useControl(group);
  return (
    <FormFieldGroup {...group}>
      <RadioGroup
        {...control}
        aria-labelledby={`${control.id}-label`}
        className={cn('gap-2.5', className)}
        onValueChange={(value) => handleChange(String(value))}
      >
        {options.map(({ value, title, description, detail, media, unavailable }) => (
          <RadioCard key={value} value={value} disabled={Boolean(unavailable)}>
            {media}
            <span className="font-bold text-[17px]">{title}</span>{' '}
            <span className="text-muted-foreground text-sm leading-normal">{description}</span>{' '}
            <span className="mt-auto flex flex-wrap items-center gap-2 pt-1.5 font-extrabold text-lg text-primary">
              {detail}
              {unavailable && (
                <span className="rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-xs">
                  {unavailable}
                </span>
              )}
            </span>
          </RadioCard>
        ))}
      </RadioGroup>
    </FormFieldGroup>
  );
}

type StepperFieldProps = GroupProps & {
  min: number;
  max: number;
  /** What to show for a number, such as “Just me” for 1. */
  format?: (value: number) => string;
};

/** A small number, changed with two buttons. Holds a number, not text. */
export function StepperField({ min, max, format = String, ...group }: StepperFieldProps) {
  const { state, handleChange } = useFieldContext<number>();
  const id = useFieldId();
  const { value } = state;
  const step = (label: string, next: number, icon: React.ReactNode) => (
    <Button
      variant="outline"
      size="icon"
      className="size-12 rounded-full border-onion bg-card aria-disabled:cursor-default aria-disabled:opacity-40"
      aria-label={label}
      // Not `disabled` at the limit: that would drop the keyboard's place in the form.
      aria-disabled={next < min || next > max}
      onClick={() => handleChange(Math.min(max, Math.max(min, next)))}
    >
      {icon}
    </Button>
  );
  return (
    <FormFieldGroup {...group}>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-note`}
        className="flex items-center gap-3"
      >
        {step('Fewer', value - 1, <MinusIcon />)}
        <output className="min-w-27 text-center font-bold text-lg">{format(value)}</output>
        {step('More', value + 1, <PlusIcon />)}
      </div>
    </FormFieldGroup>
  );
}

function ErrorOnly() {
  const errors = useFieldError();
  return errors && <FieldError errors={errors} />;
}

type OptionsFieldProps = {
  label: string;
  description?: string;
  /** What one is called. */
  noun?: string;
  min: number;
  max: number;
  /** Options can be reworded and added, but not removed. */
  keepAll?: boolean;
  /** The number field that holds which option is right. -1 is none. */
  rightName?: string;
};

function OptionField({
  name,
  side,
  end,
}: { name: string } & Record<'side' | 'end', React.ReactNode>) {
  const { handleChange } = useFieldContext<string>();
  const { id, ...control } = useControl({});
  const errors = useFieldError();
  return (
    <Field data-invalid={errors !== null}>
      <div className="flex items-center gap-2">
        {side}
        <Input
          {...control}
          aria-label={name}
          onChange={(event) => handleChange(event.target.value)}
        />
        {end}
      </div>
      {errors && <FieldError id={`${id}-note`} errors={errors} />}
    </Field>
  );
}

/** A list of short answers. Needs `mode="array"` on its `<form.AppField>`. */
export function OptionsField(props: OptionsFieldProps) {
  const { label, description, noun = 'answer', min, max, keepAll, rightName } = props;
  const list = useFieldContext<string[]>();
  const options = list.state.value;
  const right = useSelector(list.form.store, ({ values }) =>
    rightName ? (values as Record<string, unknown>)[rightName] : null,
  );
  const setRight = (index: number) => rightName && list.form.setFieldValue(rightName, index);
  const remove = (index: number) => {
    list.removeValue(index);
    if (typeof right !== 'number') return;
    if (index === right) setRight(-1);
    if (index < right) setRight(right - 1);
  };

  const rows = options.map((_, i) => {
    const name = `${noun[0]?.toUpperCase()}${noun.slice(1)} ${i + 1}`;
    return (
      <FormField form={list.form} key={i} name={`${list.name}[${i}]`}>
        {(field) => (
          <fieldContext.Provider value={field}>
            <OptionField
              name={name}
              side={
                rightName && (
                  <span className="grid size-11 shrink-0 place-items-center">
                    <RadioGroupItem
                      value={i}
                      aria-label={`${name} is right`}
                      className="size-5 border-muted-foreground bg-card after:-inset-3 [&>span]:size-full"
                    />
                  </span>
                )
              }
              end={
                !keepAll &&
                options.length > min && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${noun} ${i + 1}`}
                    onClick={() => remove(i)}
                  >
                    <XIcon />
                  </Button>
                )
              }
            />
          </fieldContext.Provider>
        )}
      </FormField>
    );
  });

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 font-medium text-sm">
        {label}
        <span aria-hidden className="ml-1 text-destructive">
          *
        </span>
      </legend>
      {description && <FieldDescription>{description}</FieldDescription>}
      {rightName ? (
        <RadioGroup
          aria-label="Right answer"
          className="gap-3"
          value={right}
          onValueChange={(value) => setRight(Number(value))}
        >
          {rows}
        </RadioGroup>
      ) : (
        rows
      )}
      <ErrorOnly />
      {rightName && (
        <FormField form={list.form} name={rightName}>
          {(field) => (
            <fieldContext.Provider value={field}>
              <ErrorOnly />
            </fieldContext.Provider>
          )}
        </FormField>
      )}
      {options.length < max && (
        <Button variant="outline" className="w-fit" onClick={() => list.pushValue('')}>
          <PlusIcon />
          Add {noun}
        </Button>
      )}
    </fieldset>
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

type SwitchFieldProps = {
  label: string;
  description?: string;
  size?: React.ComponentProps<typeof Switch>['size'];
  className?: string;
};

export function SwitchField({ label, description, size, className }: SwitchFieldProps) {
  const field = useFieldContext<boolean>();
  return (
    <FieldLabel
      className={cn(
        'min-h-11 items-center justify-between has-data-checked:bg-transparent',
        className,
      )}
    >
      {description ? (
        <span className="grid gap-0.5">
          {label}
          <span className="font-normal text-muted-foreground">{description}</span>
        </span>
      ) : (
        label
      )}
      <Switch size={size} checked={field.state.value} onCheckedChange={field.handleChange} />
    </FieldLabel>
  );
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
            <ErrorOnly />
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
  const id = React.useId();
  return (
    <FormId.Provider value={`${id}-`}>
      <form
        {...props}
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          const element = event.currentTarget;
          // Whoever saves says what went wrong. The form only stays open.
          await form.handleSubmit().catch(() => {});
          const wrong = element.querySelector<HTMLElement>('[aria-invalid="true"]');
          (wrong?.querySelector<HTMLElement>('[role=radio]') ?? wrong)?.focus();
        }}
      />
    </FormId.Provider>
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
