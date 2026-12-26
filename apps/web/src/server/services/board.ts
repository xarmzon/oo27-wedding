import type { NoteValues, TaskValues } from '@oo27/core/board';
import type { TaskStatus } from '@oo27/core/enums';
import { type Db, schema, ulid } from '@oo27/db';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { audit } from './audit.ts';

const { notes, tasks } = schema;

const taskColumns = {
  id: tasks.id,
  title: tasks.title,
  details: tasks.details,
  side: tasks.side,
  doer: tasks.doer,
  doerName: tasks.doerName,
  dueOn: tasks.dueOn,
  priority: tasks.priority,
  status: tasks.status,
  waitingFor: tasks.waitingFor,
  checklist: tasks.checklist,
  doneAt: tasks.doneAt,
};
const noteColumns = {
  id: notes.id,
  text: notes.text,
  pinned: notes.pinned,
  updatedAt: notes.updatedAt,
};

/** Everything in one read, so the page searches and sorts without waiting. */
export async function getBoard(db: Db) {
  const [cards, jotted] = await db.batch([
    db.select(taskColumns).from(tasks).where(isNull(tasks.deletedAt)).orderBy(desc(tasks.id)),
    db.select(noteColumns).from(notes).where(isNull(notes.deletedAt)).orderBy(desc(notes.id)),
  ]);
  return { tasks: cards, notes: jotted };
}

const activeTask = (id: string) => and(eq(tasks.id, id), isNull(tasks.deletedAt));
const activeNote = (id: string) => and(eq(notes.id, id), isNull(notes.deletedAt));

const findTask = async (db: Db, id: string) =>
  (await db.select(taskColumns).from(tasks).where(activeTask(id)))[0];
const findNote = async (db: Db, id: string) =>
  (await db.select(noteColumns).from(notes).where(activeNote(id)))[0];

const doneAtFor = (status: TaskStatus, before?: string | null) =>
  status === 'done' ? (before ?? new Date().toISOString()) : null;

/** With `noteId`, the new card takes the place of that note. */
export async function saveTask(
  db: Db,
  actor: string,
  id: string | undefined,
  form: TaskValues,
  noteId?: string,
) {
  const before = id ? await findTask(db, id) : undefined;
  if (id && !before) return false;
  const after = {
    title: form.title,
    details: form.details || null,
    side: form.side,
    doer: form.doer || null,
    doerName: (form.doer === 'someone_else' && form.doerName) || null,
    dueOn: form.dueOn || null,
    priority: form.priority,
    status: form.status,
    waitingFor: form.status === 'blocked' ? form.waitingFor : null,
    checklist: form.checklist.map((step) => ({ ...step, id: step.id || ulid() })),
  };
  const row = { ...after, doneAt: doneAtFor(form.status, before?.doneAt) };
  if (id) {
    await db.batch([
      db.update(tasks).set(row).where(activeTask(id)),
      audit(db, { actor, action: 'update', entity: 'task', entityId: id, before, after }),
    ]);
    return true;
  }
  const created = ulid();
  const add = [
    db.insert(tasks).values({ id: created, ...row }),
    audit(db, { actor, action: 'create', entity: 'task', entityId: created, after }),
  ] as const;
  const note = noteId && (await findNote(db, noteId));
  await db.batch(note ? [...add, ...deleteNote(db, actor, note)] : add);
  return true;
}

export async function moveTask(
  db: Db,
  actor: string,
  id: string,
  status: TaskStatus,
  reason?: string,
) {
  const before = await findTask(db, id);
  if (!before) return false;
  const waitingFor = status === 'blocked' ? (reason ?? null) : null;
  if (before.status === status && before.waitingFor === waitingFor) return true;
  await db.batch([
    db
      .update(tasks)
      .set({ status, waitingFor, doneAt: doneAtFor(status, before.doneAt) })
      .where(activeTask(id)),
    audit(db, {
      actor,
      action: 'status',
      entity: 'task',
      entityId: id,
      before: { status: before.status, waitingFor: before.waitingFor },
      after: { status, waitingFor },
    }),
  ]);
  return true;
}

export async function tickStep(db: Db, actor: string, id: string, stepId: string, done: boolean) {
  const before = await findTask(db, id);
  const index = before?.checklist.findIndex((step) => step.id === stepId) ?? -1;
  if (!before || index < 0) return false;
  const checklist = before.checklist.map((step, i) => (i === index ? { ...step, done } : step));
  await db.batch([
    db
      .update(tasks)
      // Only this step, so two people can tick the same list at once.
      .set({
        checklist: sql`json_set(${tasks.checklist}, ${`$[${index}].done`}, json(${String(done)}))`,
      })
      .where(activeTask(id)),
    audit(db, {
      actor,
      action: 'update',
      entity: 'task',
      entityId: id,
      before: { checklist: before.checklist },
      after: { checklist },
    }),
  ]);
  return true;
}

export async function removeTask(db: Db, actor: string, id: string) {
  const before = await findTask(db, id);
  if (!before) return;
  await db.batch([
    db.update(tasks).set({ deletedAt: new Date().toISOString() }).where(activeTask(id)),
    audit(db, { actor, action: 'delete', entity: 'task', entityId: id, before }),
  ]);
}

export async function restoreTask(db: Db, actor: string, id: string) {
  await db.batch([
    db.update(tasks).set({ deletedAt: null }).where(eq(tasks.id, id)),
    audit(db, { actor, action: 'restore', entity: 'task', entityId: id }),
  ]);
}

export async function saveNote(db: Db, actor: string, id: string | undefined, after: NoteValues) {
  if (id) {
    const before = await findNote(db, id);
    if (!before) return false;
    await db.batch([
      db.update(notes).set(after).where(activeNote(id)),
      audit(db, { actor, action: 'update', entity: 'note', entityId: id, before, after }),
    ]);
    return true;
  }
  const created = ulid();
  await db.batch([
    db.insert(notes).values({ id: created, ...after }),
    audit(db, { actor, action: 'create', entity: 'note', entityId: created, after }),
  ]);
  return true;
}

export async function pinNote(db: Db, actor: string, id: string, pinned: boolean) {
  const before = await findNote(db, id);
  if (!before) return false;
  await db.batch([
    // Pinning is not writing, so “Edited 3 days ago” stays true.
    db.update(notes).set({ pinned, updatedAt: before.updatedAt }).where(activeNote(id)),
    audit(db, {
      actor,
      action: 'update',
      entity: 'note',
      entityId: id,
      before: { pinned: before.pinned },
      after: { pinned },
    }),
  ]);
  return true;
}

type SavedNote = NonNullable<Awaited<ReturnType<typeof findNote>>>;

const deleteNote = (db: Db, actor: string, { id, ...before }: SavedNote) =>
  [
    db.update(notes).set({ deletedAt: new Date().toISOString() }).where(activeNote(id)),
    audit(db, { actor, action: 'delete', entity: 'note', entityId: id, before }),
  ] as const;

export async function removeNote(db: Db, actor: string, id: string) {
  const note = await findNote(db, id);
  if (note) await db.batch(deleteNote(db, actor, note));
}

export async function restoreNote(db: Db, actor: string, id: string) {
  await db.batch([
    db.update(notes).set({ deletedAt: null }).where(eq(notes.id, id)),
    audit(db, { actor, action: 'restore', entity: 'note', entityId: id }),
  ]);
}
