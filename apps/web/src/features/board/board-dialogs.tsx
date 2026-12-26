import { type Note, splitNote, type Task, taskFromNote } from '@oo27/core/board';
import { moneyOn } from '@oo27/core/board-money';
import type { Calculation } from '@oo27/core/calculations';
import type { TaskStatus } from '@oo27/core/enums';
import { formatNaira } from '@oo27/core/money';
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
import { type ReactNode, useState } from 'react';
import { CalculationForm } from '../calculations/calculation-form.tsx';
import { type MoneyDialog, MoneyDialogs } from '../money/money-dialogs.tsx';
import type { Money } from '../money/queries.ts';
import { BlockForm } from './block-form.tsx';
import { LinkMoney } from './link-money.tsx';
import { NoteForm } from './note-form.tsx';
import { useBoardMutations } from './queries.ts';
import { TaskForm } from './task-form.tsx';
import type { MoveTask } from './task-menu.tsx';
import { TaskView } from './task-view.tsx';

type Question =
  | { type: 'delete-task'; task: Task }
  | { type: 'delete-note'; note: Note }
  /** A card that is moved to Done with something still to pay. */
  | { type: 'done'; task: Task; owedKobo: number };
export type BoardDialog =
  | { type: 'task'; task?: Task; status?: TaskStatus; note?: Note }
  | { type: 'block'; task: Task }
  | { type: 'note'; note?: Note }
  | { type: 'expense'; task: Task }
  | { type: 'calculation'; task: Task; calculation?: Calculation }
  | { type: 'link'; task: Task }
  | Question;
export type OpenDialog = (dialog: BoardDialog) => void;

type Props = {
  dialog: BoardDialog | null;
  /** The card in the address, shown when nothing else is open. */
  card: Task | undefined;
  money: Money;
  move: MoveTask;
  open: OpenDialog;
  /** Back to the card, if there is one. */
  close: () => void;
  closeAll: () => void;
  isMobile: boolean;
};

const questionOf = (dialog: BoardDialog | null): Question | undefined =>
  dialog?.type === 'delete-task' || dialog?.type === 'delete-note' || dialog?.type === 'done'
    ? dialog
    : undefined;

export function BoardDialogs(props: Props) {
  const { dialog, card, money, move, open, close, closeAll, isMobile } = props;
  const [payment, setPayment] = useState<MoneyDialog | null>(null);
  const question = questionOf(dialog);
  // The forms of the Money page, over the card they belong to.
  const moneyDialog: MoneyDialog | null =
    dialog?.type === 'expense' ? { type: 'expense', task: dialog.task } : payment;
  const isCovered = question !== undefined || moneyDialog !== null;
  const closeMoney = () => {
    setPayment(null);
    if (dialog?.type === 'expense') close();
  };

  const content = (): ReactNode => {
    switch (dialog?.type) {
      case 'task':
        return (
          <TaskForm
            task={dialog.task}
            status={dialog.status}
            owedKobo={dialog.task && moneyOn(dialog.task.id, money).owedKobo}
            note={dialog.note && { id: dialog.note.id, ...taskFromNote(dialog.note.text) }}
            close={close}
          />
        );
      case 'block':
        return <BlockForm task={dialog.task} close={close} />;
      case 'note':
        return <NoteForm note={dialog.note} close={close} />;
      case 'calculation':
        return (
          <CalculationForm
            calculation={dialog.calculation}
            task={dialog.calculation ? undefined : dialog.task}
            money={money}
            close={close}
          />
        );
      case 'link':
        return <LinkMoney task={dialog.task} money={money} close={close} />;
      default:
        return (
          card && (
            <TaskView task={card} money={money} move={move} open={open} openMoney={setPayment} />
          )
        );
    }
  };

  return (
    <>
      <Drawer
        open={!isCovered && (dialog !== null || card !== undefined)}
        onOpenChange={(isOpen) => {
          if (!isOpen) closeAll();
        }}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>{content()}</DrawerContent>
      </Drawer>
      <MoneyDialogs
        dialog={moneyDialog}
        money={money}
        open={setPayment}
        close={closeMoney}
        isMobile={isMobile}
      />
      <AlertDialog
        open={question !== undefined}
        onOpenChange={(isOpen) => {
          if (!isOpen) close();
        }}
      >
        <AlertDialogContent>
          {question && <Confirm question={question} close={close} closeAll={closeAll} />}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

type ConfirmProps = { question: Question; close: () => void; closeAll: () => void };

function Confirm({ question, close, closeAll }: ConfirmProps) {
  const { move, remove, removeNote } = useBoardMutations();
  if (question.type === 'done') {
    const { task, owedKobo } = question;
    return (
      <>
        <AlertDialogHeader>
          <AlertDialogTitle>{formatNaira(owedKobo)} is still to pay</AlertDialogTitle>
          <AlertDialogDescription>
            “{task.title}” isn’t fully paid. You can move it to Done anyway, and pay the rest later
            from the Money page.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Leave it where it is</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              move.mutate({ task, status: 'done' });
              close();
            }}
          >
            Move to Done
          </AlertDialogAction>
        </AlertDialogFooter>
      </>
    );
  }
  const isNote = question.type === 'delete-note';
  const name = isNote ? splitNote(question.note.text).heading : question.task.title;
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle className="break-words">Delete “{name}”?</AlertDialogTitle>
        <AlertDialogDescription>
          {!isNote && 'Its expenses and calculations stay on their own pages. '}
          You can undo this for a few seconds.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep {isNote ? 'note' : 'card'}</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          onClick={() => {
            if (isNote) removeNote.mutate(question.note.id);
            else remove.mutate(question.task.id);
            closeAll();
          }}
        >
          Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
