import { type Note, splitNote, type Task, taskFromNote } from '@oo27/core/board';
import type { TaskStatus } from '@oo27/core/enums';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@oo27/ui/components/alert-dialog';
import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import { BlockForm } from './block-form.tsx';
import { NoteForm } from './note-form.tsx';
import { useBoardMutations } from './queries.ts';
import { TaskForm } from './task-form.tsx';
import type { MoveTask } from './task-menu.tsx';
import { TaskView } from './task-view.tsx';

export type BoardDialog =
  | { type: 'task'; task?: Task; status?: TaskStatus; note?: Note }
  | { type: 'block'; task: Task }
  | { type: 'note'; note?: Note }
  | { type: 'delete-task'; task: Task }
  | { type: 'delete-note'; note: Note };
export type OpenDialog = (dialog: BoardDialog) => void;

type Props = {
  dialog: BoardDialog | null;
  /** The card in the address, shown when no form is open. */
  card: Task | undefined;
  move: MoveTask;
  open: OpenDialog;
  /** Back to the card, if there is one. */
  close: () => void;
  closeAll: () => void;
  isMobile: boolean;
};

export function BoardDialogs({ dialog, card, move, open, close, closeAll, isMobile }: Props) {
  const { remove, removeNote } = useBoardMutations();
  const isQuestion = dialog?.type === 'delete-task' || dialog?.type === 'delete-note';
  return (
    <>
      <Drawer
        open={isQuestion ? false : dialog !== null || card !== undefined}
        onOpenChange={(isOpen) => {
          if (!isOpen) closeAll();
        }}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>
          {dialog?.type === 'task' ? (
            <TaskForm
              task={dialog.task}
              status={dialog.status}
              note={dialog.note && { id: dialog.note.id, ...taskFromNote(dialog.note.text) }}
              close={close}
            />
          ) : dialog?.type === 'block' ? (
            <BlockForm task={dialog.task} close={close} />
          ) : dialog?.type === 'note' ? (
            <NoteForm note={dialog.note} close={close} />
          ) : (
            card && <TaskView task={card} move={move} open={open} />
          )}
        </DrawerContent>
      </Drawer>
      <AlertDialog
        open={isQuestion}
        onOpenChange={(isOpen) => {
          if (!isOpen) closeAll();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-words">
              Delete “{dialog?.type === 'delete-task' && dialog.task.title}
              {dialog?.type === 'delete-note' && splitNote(dialog.note.text).heading}”?
            </AlertDialogTitle>
            <AlertDialogDescription>You can undo this for a few seconds.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              Keep {dialog?.type === 'delete-note' ? 'note' : 'card'}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (dialog?.type === 'delete-task') remove.mutate(dialog.task.id);
                if (dialog?.type === 'delete-note') removeNote.mutate(dialog.note.id);
                closeAll();
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
