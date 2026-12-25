import { noteFormSchema, taskFormSchema } from '@oo27/core/board';
import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { listActivity } from './activity.ts';
import {
  getBoard,
  moveTask,
  pinNote,
  removeNote,
  removeTask,
  restoreNote,
  restoreTask,
  saveNote,
  saveTask,
  tickStep,
} from './board.ts';
import { getDashboard } from './dashboard.ts';
import { getLive } from './live.ts';
import { buildSnapshot } from './snapshot.ts';
import { createTestDb } from './test-db.ts';

const { auditLog, notes, tasks } = schema;
const actor = 'kayode@example.com';

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  await test.database.batch(buildSeed({ samples: false }).map((sql) => test.database.prepare(sql)));
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([db.delete(tasks), db.delete(notes), db.delete(auditLog)]);
});

const form = (values: object = {}) =>
  taskFormSchema.parse({
    title: 'Secret fitting',
    details: 'Private details',
    side: 'bride',
    doer: 'someone_else',
    doerName: 'Private helper',
    dueOn: '2027-03-01',
    priority: 'high',
    status: 'todo',
    waitingFor: '',
    checklist: [
      { id: '', text: 'Call', done: false },
      { id: '', text: 'Pay', done: false },
    ],
    ...values,
  });
const note = (text: string, pinned = false) => noteFormSchema.parse({ text, pinned });

async function add(values: object = {}) {
  await saveTask(db, actor, undefined, form(values));
  const task = (await getBoard(db)).tasks[0];
  if (!task) throw new Error('No card');
  return task;
}
async function first(id: string) {
  const task = (await getBoard(db)).tasks.find((row) => row.id === id);
  if (!task) throw new Error('No card');
  return task;
}

it('saves a card, and its steps keep their IDs when it is edited', async () => {
  const task = await add();
  expect(task).toMatchObject({ doer: 'someone_else', doerName: 'Private helper', doneAt: null });
  expect(task.checklist.every(({ id }) => id.length === 26)).toBe(true);
  const edited = form({ doer: 'bride', checklist: task.checklist.slice(1) });
  expect(await saveTask(db, actor, task.id, edited)).toBe(true);
  expect(await first(task.id)).toMatchObject({
    doer: 'bride',
    doerName: null,
    checklist: [task.checklist[1]],
  });
  expect(await saveTask(db, actor, '01HZZZZZZZZZZZZZZZZZZZZZZZ', form())).toBe(false);
});

it('moves a card, and remembers why it is blocked only while it is', async () => {
  const { id } = await add();
  await moveTask(db, actor, id, 'blocked', 'The tailor');
  expect(await first(id)).toMatchObject({ status: 'blocked', waitingFor: 'The tailor' });
  await moveTask(db, actor, id, 'done');
  const done = await first(id);
  expect(done).toMatchObject({ status: 'done', waitingFor: null });
  expect(done.doneAt).toContain('T');
  await saveTask(db, actor, id, form({ status: 'done', title: 'New title' }));
  expect((await first(id)).doneAt).toBe(done.doneAt);
  await moveTask(db, actor, id, 'todo');
  expect((await first(id)).doneAt).toBeNull();

  const { rows } = await listActivity(db, { area: 'task', page: 1 });
  expect(rows.find(({ action }) => action === 'status')).toMatchObject({
    name: 'New title',
    details: [{ label: 'Status', before: 'Done', after: 'To do' }],
  });
});

it('ticks one step and leaves the others', async () => {
  const { id, checklist } = await add();
  const [call, pay] = checklist;
  if (!call || !pay) throw new Error('No steps');
  await Promise.all([
    tickStep(db, actor, id, call.id, true),
    tickStep(db, actor, id, pay.id, true),
  ]);
  expect((await first(id)).checklist.map(({ done }) => done)).toEqual([true, true]);
  await tickStep(db, actor, id, call.id, false);
  expect((await first(id)).checklist).toEqual([call, { ...pay, done: true }]);
  expect(await tickStep(db, actor, id, id, true)).toBe(false);
});

it('deletes a card, and Undo brings it back', async () => {
  const { id } = await add();
  await removeTask(db, actor, id);
  expect((await getBoard(db)).tasks).toEqual([]);
  expect(await moveTask(db, actor, id, 'done')).toBe(false);
  await restoreTask(db, actor, id);
  expect((await getBoard(db)).tasks).toHaveLength(1);
});

it('pins a note without calling it edited, and turns it into a card', async () => {
  await saveNote(db, actor, undefined, note('Hall\nLate music?'));
  const [saved] = (await getBoard(db)).notes;
  if (!saved) throw new Error('No note');
  await pinNote(db, actor, saved.id, true);
  expect((await getBoard(db)).notes).toEqual([{ ...saved, pinned: true }]);
  await removeNote(db, actor, saved.id);
  expect((await getBoard(db)).notes).toEqual([]);
  await restoreNote(db, actor, saved.id);

  await saveTask(db, actor, undefined, form({ title: 'Hall' }), saved.id);
  const board = await getBoard(db);
  expect([board.tasks.length, board.notes.length]).toEqual([1, 0]);
  const { rows } = await listActivity(db, { area: 'note', page: 1 });
  expect(rows[0]?.name).toBe('Hall');
});

it('tells the dashboard what is late or due within a week', async () => {
  await add({ title: 'Late', dueOn: '2027-01-01' });
  await add({ title: 'In a week', dueOn: '2027-01-17' });
  await add({ title: 'Later', dueOn: '2027-01-18' });
  await add({ title: 'Undated', dueOn: '' });
  await add({ title: 'Finished', dueOn: '2027-01-01', status: 'done' });
  const { due } = await getDashboard(db, new Date('2027-01-10T12:00:00Z'));
  expect(due.map(({ title }) => title)).toEqual(['Late', 'In a week']);
});

it('never reaches guests', async () => {
  await add({ status: 'blocked', waitingFor: 'Private reason' });
  await saveNote(db, actor, undefined, note('Private note'));
  const published = JSON.stringify([
    await buildSnapshot(db),
    await getLive(db, new Date('2027-06-26T12:00:00Z')),
  ]);
  expect(published).not.toContain('Private');
  expect(published).not.toContain('Secret fitting');
});
