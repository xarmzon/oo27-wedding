import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@oo27/ui/components/alert-dialog';
import { Button } from '@oo27/ui/components/button';
import { useState } from 'react';
import { usePublish } from './queries.ts';

/** `what` finishes the question, as in "Publish 3 changes?" */
export function PublishButton({ what }: { what: string }) {
  const publish = usePublish();
  const [isAsking, setIsAsking] = useState(false);
  return (
    <AlertDialog open={isAsking} onOpenChange={setIsAsking}>
      <AlertDialogTrigger render={<Button disabled={publish.isPending} />}>
        {publish.isPending ? 'Starting…' : 'Publish now'}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Publish {what}?</AlertDialogTitle>
          <AlertDialogDescription>
            Everyone who opens the site will see this in about 2 minutes. You can’t undo a publish.
            To go back, change it here and publish again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Not yet</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              publish.mutate();
              setIsAsking(false);
            }}
          >
            Publish
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
