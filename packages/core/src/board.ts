import { z } from 'zod';
import {
  expenseSides,
  type TaskDoer,
  type TaskPriority,
  type TaskStatus,
  taskDoers,
  taskPriorities,
  taskStatuses,
} from './enums.ts';
import { daysUntil } from './time.ts';

export const boardTabs = ['board', 'notes', 'analysis'] as const;
export const MOST_STEPS = 30;
export const SOON_DAYS = 7;
const LONGEST_TITLE = 80;
const LONGEST_NOTE = 4000;

export const statusLabels: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  blocked: 'Blocked',
  in_review: 'In review',
  done: 'Done',
};

export const doerLabels: Record<TaskDoer, string> = {
  groom: 'Groom',
  bride: 'Bride',
  both: 'Both of you',
  someone_else: 'Someone else',
};

const id = z.ulid();
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max.toLocaleString('en-GB')} characters or fewer`);

export const boardSearchSchema = z.object({
  tab: z.enum(boardTabs).catch('board'),
  q: z.coerce.string().trim().max(80).optional().catch(undefined),
  side: z.enum(expenseSides).optional().catch(undefined),
  doer: z.enum(taskDoers).optional().catch(undefined),
  /** The column a phone shows. */
  status: z.enum(taskStatuses).catch('todo'),
  /** The card that is open. */
  card: id.optional().catch(undefined),
});
export type BoardSearch = z.output<typeof boardSearchSchema>;
export type TaskFilter = Pick<BoardSearch, 'q' | 'side' | 'doer'>;

const waitingFor = text(200);
const needsReason = 'Say what it is waiting for';

const stepSchema = z.object({
  /** Empty until it is saved. */
  id: z.literal('').or(id),
  text: text(120),
  done: z.boolean(),
});

export const taskFormSchema = z
  .object({
    title: text(LONGEST_TITLE).min(1, 'Enter a title'),
    details: text(LONGEST_NOTE),
    side: z.enum(expenseSides, 'Choose one'),
    doer: z.literal('').or(z.enum(taskDoers)),
    /** Only when someone else does it. */
    doerName: text(80),
    dueOn: z
      .literal('')
      .or(
        z.iso
          .date('Choose a date')
          .refine((day) => day >= '2025-01-01' && day <= '2029-12-31', 'Check the year'),
      ),
    priority: z.enum(taskPriorities, 'Choose one'),
    status: z.enum(taskStatuses),
    /** Only while it is blocked. */
    waitingFor,
    /** A step left empty is dropped. */
    checklist: z
      .array(stepSchema)
      .max(MOST_STEPS)
      .transform((steps) => steps.filter((step) => step.text !== '')),
  })
  .refine((task) => task.status !== 'blocked' || task.waitingFor !== '', {
    path: ['waitingFor'],
    error: needsReason,
  });
export type TaskForm = z.input<typeof taskFormSchema>;
export type TaskValues = z.output<typeof taskFormSchema>;

export const blockFormSchema = z.object({ waitingFor: waitingFor.min(1, needsReason) });

export const saveTaskSchema = z.object({
  id: id.optional(),
  /** The note it was made from, which it replaces. */
  noteId: id.optional(),
  form: taskFormSchema,
});
export const moveTaskSchema = z
  .object({ id, status: z.enum(taskStatuses), waitingFor: waitingFor.optional() })
  .refine((move) => move.status !== 'blocked' || move.waitingFor, needsReason);
export const tickStepSchema = z.object({ id, stepId: id, done: z.boolean() });
export const taskIdSchema = id;

export const noteFormSchema = z.object({
  text: text(LONGEST_NOTE).min(1, 'Write something first'),
  pinned: z.boolean(),
});
export type NoteForm = z.input<typeof noteFormSchema>;
export type NoteValues = z.output<typeof noteFormSchema>;
export const saveNoteSchema = z.object({ id: id.optional(), form: noteFormSchema });
export const pinNoteSchema = z.object({ id, pinned: z.boolean() });
export const noteIdSchema = id;

export type TaskStep = { id: string; text: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  details: string | null;
  side: (typeof expenseSides)[number];
  doer: TaskDoer | null;
  doerName: string | null;
  /** `2027-03-31` */
  dueOn: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  waitingFor: string | null;
  checklist: TaskStep[];
  doneAt: string | null;
};

export type Note = { id: string; text: string; pinned: boolean; updatedAt: string };

export const doerText = ({ doer, doerName }: Pick<Task, 'doer' | 'doerName'>) =>
  doer && (doerName || doerLabels[doer]);

export type DueState = 'overdue' | 'soon' | 'later';

type Dated = Pick<Task, 'dueOn' | 'status'>;

/** Null for a card without a date, and for one that is done. */
export function dueState({ dueOn, status }: Dated, now: Date): DueState | null {
  if (!dueOn || status === 'done') return null;
  const days = daysUntil(dueOn, now);
  if (days < 0) return 'overdue';
  return days <= SOON_DAYS ? 'soon' : 'later';
}

const priorityOrder: Record<TaskPriority, number> = { high: 0, normal: 1, low: 2 };
const NO_DAY = '9999';

/** Late cards first, then by priority, then by date. What was finished last leads the done ones. */
function mostPressing(now: Date) {
  const lateness = (task: Task) => (dueState(task, now) === 'overdue' ? 0 : 1);
  return (a: Task, b: Task) =>
    (b.doneAt ?? '').localeCompare(a.doneAt ?? '') ||
    lateness(a) - lateness(b) ||
    priorityOrder[a.priority] - priorityOrder[b.priority] ||
    (a.dueOn ?? NO_DAY).localeCompare(b.dueOn ?? NO_DAY) ||
    b.id.localeCompare(a.id);
}

const includes = (values: (string | null)[], q: string | undefined) => {
  const wanted = q?.toLowerCase();
  return !wanted || values.some((value) => value?.toLowerCase().includes(wanted));
};

/** The cards that match, in their columns. */
export function columnsOf(tasks: readonly Task[], { q, side, doer }: TaskFilter, now: Date) {
  const matches = tasks
    .filter(
      (task) =>
        (!side || task.side === side) &&
        (!doer || task.doer === doer) &&
        includes(
          [
            task.title,
            task.details,
            task.waitingFor,
            task.doerName,
            ...task.checklist.map((step) => step.text),
          ],
          q,
        ),
    )
    .toSorted(mostPressing(now));
  return taskStatuses.map((status) => ({
    status,
    label: statusLabels[status],
    tasks: matches.filter((task) => task.status === status),
  }));
}

/** Pinned ones first, then the last one written. */
export const findNotes = (notes: readonly Note[], q?: string) =>
  notes
    .filter((note) => includes([note.text], q))
    .toSorted(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt),
    );

/** A note has no title, so its first line is its name. */
export function splitNote(note: string) {
  const [first = '', ...rest] = note.trim().split('\n');
  return { heading: first.trim(), rest: rest.join('\n').trim() };
}

/** A first line that is too long for a title stays whole in the details. */
export function taskFromNote(note: string): Pick<TaskForm, 'title' | 'details'> {
  const { heading, rest } = splitNote(note);
  if (heading.length <= LONGEST_TITLE) return { title: heading, details: rest };
  const cut = heading.slice(0, LONGEST_TITLE);
  return { title: `${cut.replace(/\s+\S*$/, '').slice(0, LONGEST_TITLE - 1)}…`, details: note };
}
