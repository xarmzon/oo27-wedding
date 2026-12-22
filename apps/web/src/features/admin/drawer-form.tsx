import { Button } from '@oo27/ui/components/button';
import {
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@oo27/ui/components/drawer';
import { FieldGroup } from '@oo27/ui/components/field';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  description?: string;
  save?: string;
  isSaving: boolean;
  onSubmit: () => void;
  close: () => void;
  children: ReactNode;
};

export function DrawerForm({ save = 'Save', ...props }: Props) {
  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        props.onSubmit();
      }}
    >
      <DrawerHeader>
        <DrawerTitle>{props.title}</DrawerTitle>
        {props.description && <DrawerDescription>{props.description}</DrawerDescription>}
      </DrawerHeader>
      <FieldGroup className="min-h-0 flex-1 overflow-y-auto p-4">{props.children}</FieldGroup>
      <DrawerFooter className="flex-row border-t pt-4">
        <Button type="submit" className="flex-1" disabled={props.isSaving}>
          {props.isSaving ? 'Saving…' : save}
        </Button>
        <Button variant="outline" onClick={props.close}>
          Cancel
        </Button>
      </DrawerFooter>
    </form>
  );
}
