import { createFormHookContexts, useSelector } from '@tanstack/react-form';

export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

/** A field shows its error once it has been edited, or after someone tries to save. */
export function useFieldError() {
  const field = useFieldContext<unknown>();
  const errors = useSelector(field.store, (state) => state.meta.errors);
  const isTouched = useSelector(field.store, (state) => state.meta.isTouched);
  const attempts = useSelector(field.form.store, (state) => state.submissionAttempts);
  return errors.length > 0 && (isTouched || attempts > 0) ? errors : null;
}
