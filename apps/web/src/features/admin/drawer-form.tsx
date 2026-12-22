import { Button } from '@oo27/ui/components/button';
import {
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@oo27/ui/components/drawer';
import { FieldGroup } from '@oo27/ui/components/field';
import { Form, SubmitButton } from '@oo27/ui/components/form-fields';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  description?: string;
  save?: string;
  loadingText?: string;
  children: ReactNode;
};

/** Goes inside `<form.AppForm>`. */
export function DrawerForm({ title, description, save = 'Save', loadingText, children }: Props) {
  return (
    <Form className="flex min-h-0 flex-1 flex-col">
      <DrawerHeader>
        <DrawerTitle>{title}</DrawerTitle>
        {description && <DrawerDescription>{description}</DrawerDescription>}
      </DrawerHeader>
      <FieldGroup className="min-h-0 flex-1 overflow-y-auto p-4">{children}</FieldGroup>
      <DrawerFooter className="flex-row border-t pt-4">
        <SubmitButton className="flex-1" loadingText={loadingText}>
          {save}
        </SubmitButton>
        <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
      </DrawerFooter>
    </Form>
  );
}
