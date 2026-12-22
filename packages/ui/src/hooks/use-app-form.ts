import { createFormHook } from '@tanstack/react-form';
import {
  CheckboxField,
  ColoursField,
  DateField,
  Form,
  MoneyField,
  NumberField,
  OptionsField,
  PhotoField,
  SelectField,
  SubmitButton,
  SwitchField,
  TextareaField,
  TextField,
} from '../components/form-fields.tsx';
import { fieldContext, formContext } from './form-context.ts';

/**
 * Every form uses this, with a zod schema as its `onChange` validator. A field is one line:
 * `<form.AppField name="name">{(field) => <field.TextField label="Name" required />}</form.AppField>`
 */
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    CheckboxField,
    ColoursField,
    DateField,
    MoneyField,
    NumberField,
    OptionsField,
    PhotoField,
    SelectField,
    SwitchField,
    TextareaField,
    TextField,
  },
  formComponents: { Form, SubmitButton },
});
