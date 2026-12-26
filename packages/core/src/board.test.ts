import { expect, it } from 'vitest';
import {
  boardSearchSchema,
  columnsOf,
  doerText,
  dueState,
  findNotes,
  moveTaskSchema,
  splitNote,
  type Task,
  type TaskForm,
  taskFormSchema,
  taskFromNote,
} from './board.ts';

const now = new Date('2027-03-10T09:00:00Z');
const id = '01HZZZZZZZZZZZZZZZZZZZZZZZ';

const task = (values: Partial<Task> = {}): Task => ({
  id: 'a',
  title: 'Taste the menu',
  details: null,
  side: 'wedding',
  doer: null,
  doerName: null,
  dueOn: null,
  priority: 'normal',
  status: 'todo',
  waitingFor: null,
  checklist: [],
  doneAt: null,
  ...values,
});
const form = (values: Partial<TaskForm> = {}): TaskForm => ({
  title: 'Taste the menu',
  details: '',
  side: 'wedding',
  doer: '',
  doerName: '',
  dueOn: '',
  priority: 'normal',
  status: 'todo',
  waitingFor: '',
  checklist: [],
  ...values,
});
const titles = (tasks: Task[], filter = {}) =>
  columnsOf(tasks, filter, now).map((column) => column.tasks.map(({ title }) => title));

it('asks a blocked card what it waits for', () => {
  const problems = (values: Partial<TaskForm>) =>
    taskFormSchema.safeParse(form(values)).error?.issues.map(({ path }) => path.join('.')) ?? [];
  expect(problems({})).toEqual([]);
  expect(problems({ title: '  ' })).toEqual(['title']);
  expect(problems({ status: 'blocked' })).toEqual(['waitingFor']);
  expect(problems({ status: 'blocked', waitingFor: 'The tailor' })).toEqual([]);
  expect(problems({ dueOn: '1999-01-01' })).toEqual(['dueOn']);
  expect(moveTaskSchema.safeParse({ id, status: 'blocked' }).success).toBe(false);
  expect(moveTaskSchema.safeParse({ id, status: 'blocked', waitingFor: ' ' }).success).toBe(false);
  expect(moveTaskSchema.safeParse({ id, status: 'done' }).success).toBe(true);
});

it('drops the steps that were left empty', () => {
  const steps = [
    { id: '', text: ' Call them ', done: true },
    { id: '', text: ' ', done: false },
  ];
  expect(taskFormSchema.parse(form({ checklist: steps })).checklist).toEqual([
    { id: '', text: 'Call them', done: true },
  ]);
});

it('counts the days in Lagos, and never calls a finished card late', () => {
  expect(dueState(task(), now)).toBeNull();
  expect(dueState(task({ dueOn: '2027-03-09' }), now)).toBe('overdue');
  expect(dueState(task({ dueOn: '2027-03-10' }), now)).toBe('soon');
  expect(dueState(task({ dueOn: '2027-03-17' }), now)).toBe('soon');
  expect(dueState(task({ dueOn: '2027-03-18' }), now)).toBe('later');
  expect(dueState(task({ dueOn: '2027-03-09', status: 'done' }), now)).toBeNull();
  expect(dueState(task({ dueOn: '2027-03-10' }), new Date('2027-03-10T23:30:00Z'))).toBe('overdue');
});

it('puts the most pressing card on top, and the last finished one first', () => {
  expect(
    titles([
      task({ title: 'low', priority: 'low' }),
      task({ title: 'later', dueOn: '2027-06-01' }),
      task({ title: 'undated' }),
      task({ title: 'high', priority: 'high' }),
      task({ title: 'sooner', dueOn: '2027-04-01' }),
      task({ title: 'late', priority: 'low', dueOn: '2027-03-01' }),
      task({ title: 'first', status: 'done', doneAt: '2027-01-01T00:00:00Z' }),
      task({ title: 'last', status: 'done', doneAt: '2027-02-01T00:00:00Z' }),
    ]),
  ).toEqual([['late', 'high', 'sooner', 'later', 'undated', 'low'], [], [], [], ['last', 'first']]);
});

it('finds cards by their words, whose they are and who does them', () => {
  const tasks = [
    task({ title: 'Gown', side: 'bride', doer: 'bride', status: 'blocked', waitingFor: 'Tailor' }),
    task({ title: 'Bus', checklist: [{ id: '1', text: 'Ask the driver', done: false }] }),
  ];
  expect(titles(tasks, { q: 'TAILOR' }).flat()).toEqual(['Gown']);
  expect(titles(tasks, { q: 'driver' }).flat()).toEqual(['Bus']);
  expect(titles(tasks, { side: 'wedding' }).flat()).toEqual(['Bus']);
  expect(titles(tasks, { doer: 'bride' }).flat()).toEqual(['Gown']);
});

it('names who does it', () => {
  expect(doerText(task())).toBeNull();
  expect(doerText(task({ doer: 'both' }))).toBe('Both of you');
  expect(doerText(task({ doer: 'someone_else' }))).toBe('Someone else');
  expect(doerText(task({ doer: 'someone_else', doerName: 'Ada' }))).toBe('Ada');
});

it('shows pinned notes first, then the last one written', () => {
  const note = (text: string, day: number, pinned = false) => ({
    id: text,
    text,
    pinned,
    updatedAt: `2027-01-0${day}T00:00:00Z`,
  });
  const notes = [note('old', 1), note('new', 3), note('pinned', 2, true)];
  expect(findNotes(notes).map(({ text }) => text)).toEqual(['pinned', 'new', 'old']);
  expect(findNotes(notes, 'NE').map(({ text }) => text)).toEqual(['pinned', 'new']);
});

it('makes a card from a note without losing a word', () => {
  expect(splitNote('\n Hall \nLate music?\nPower?')).toEqual({
    heading: 'Hall',
    rest: 'Late music?\nPower?',
  });
  expect(taskFromNote('Hall\nLate music?')).toEqual({ title: 'Hall', details: 'Late music?' });
  const long = `${'word '.repeat(30)}end`;
  const { title, details } = taskFromNote(long);
  expect(title).toMatch(/word…$/);
  expect(title.length).toBeLessThanOrEqual(80);
  expect(details).toBe(long);
  expect(taskFromNote('x'.repeat(200)).title).toHaveLength(80);
});

it('ignores a broken link', () => {
  expect(boardSearchSchema.parse({ tab: 'x', status: 'x', card: 'x', side: 'x' })).toEqual({
    tab: 'board',
    status: 'todo',
  });
});
