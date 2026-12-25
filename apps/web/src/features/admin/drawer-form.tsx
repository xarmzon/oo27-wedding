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
import { useDraft } from './use-draft.ts';

type Props = {
  /** The record, such as `guest:${id}`, so an unsaved form comes back. Null when it has nothing to keep. */
  draft: string | null;
  title: string;
  description?: string;
  save?: string;
  loadingText?: string;
  children: ReactNode;
};

/** Goes inside `<form.AppForm>`. */
export function DrawerForm({
  draft,
  title,
  description,
  save = 'Save',
  loadingText,
  children,
}: Props) {
  const { isRestored, startAgain, drop } = useDraft(draft);
  return (
    <Form className="flex min-h-0 flex-1 flex-col">
      <DrawerHeader>
        <DrawerTitle>{title}</DrawerTitle>
        {description && <DrawerDescription>{description}</DrawerDescription>}
      </DrawerHeader>
      <FieldGroup className="min-h-0 flex-1 overflow-y-auto p-4">
        {isRestored && (
          <div
            role="status"
            className="grid justify-items-start rounded-xl bg-secondary px-3.5 pt-3"
          >
            <p>This is what you typed last time. It isn’t saved yet.</p>
            <Button variant="link" className="px-0 underline" onClick={startAgain}>
              Start again
            </Button>
          </div>
        )}
        {children}
      </FieldGroup>
      <DrawerFooter className="flex-row border-t pt-4">
        <SubmitButton className="flex-1" loadingText={loadingText}>
          {save}
        </SubmitButton>
        <DrawerClose render={<Button variant="outline" />} onClick={drop}>
          Cancel
        </DrawerClose>
      </DrawerFooter>
    </Form>
  );
}
