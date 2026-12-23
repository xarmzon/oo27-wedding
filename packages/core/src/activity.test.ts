import { expect, it } from 'vitest';
import {
  activitySearchSchema,
  areaOptions,
  entryDetails,
  entryName,
  sameArea,
} from './activity.ts';

const names = new Map([
  ['a', 'Ada'],
  ['b', 'Bisi'],
]);
const nameOf = (id: string) => names.get(id);
const entry = (values: Partial<Parameters<typeof entryName>[0]>) => ({
  action: 'update',
  entity: 'signup',
  entityId: 'a',
  before: null,
  after: null,
  ...values,
});
const details = (values: Parameters<typeof entry>[0]) => entryDetails(entry(values), nameOf);

it('shows only what changed, in the words of the form', () => {
  expect(
    details({
      before: { id: 'a', name: 'Ada', partySize: 2, phoneE164: null, whatsappOptIn: false },
      after: { name: 'Ada', partySize: 3, phoneE164: '+2348031234567', whatsappOptIn: true },
    }),
  ).toEqual([
    { label: 'People', before: '2', after: '3' },
    { label: 'Phone', before: '', after: '0803 123 4567' },
    { label: 'WhatsApp updates', before: 'No', after: 'Yes' },
  ]);
});

it('shows one side for something added or deleted', () => {
  expect(details({ action: 'create', after: { question: 'When?', visible: true } })).toEqual([
    { label: 'Question', after: 'When?' },
    { label: 'On the site', after: 'Yes' },
  ]);
  expect(details({ action: 'delete', before: { id: 'x', sort: 1, question: 'When?' } })).toEqual([
    { label: 'Question', before: 'When?' },
  ]);
});

it('says nothing when nothing changed', () => {
  expect(
    details({
      before: { title: 'Same', adminNote: null },
      after: { title: 'Same', adminNote: '' },
    }),
  ).toEqual([]);
  expect(details({ action: 'hide' })).toEqual([]);
});

it('formats money, answers, dates and photos', () => {
  expect(
    details({
      action: 'payment',
      before: { amountPaidKobo: 0, status: 'reserved' },
      after: { amountKobo: 2_300_000, reference: '', date: '2026-12-23' },
    }),
  ).toEqual([
    { label: 'Amount', after: '₦23,000' },
    { label: 'Date paid', after: '23 Dec 2026' },
  ]);
  expect(
    details({
      before: { options: ['Sayo', 'Kayode'], correctIndex: 0, imageKey: 'old' },
      after: { correctIndex: 1, imageKey: 'new' },
    }),
  ).toEqual([
    { label: 'Right answer', before: 'Sayo', after: 'Kayode' },
    { label: 'Photo', before: 'A photo', after: 'A new photo' },
  ]);
});

it('names what was moved, merged or reset', () => {
  expect(details({ action: 'reorder', before: ['a', 'b'], after: ['b', 'a', 'gone'] })).toEqual([
    { label: 'Order', before: '1. Ada\n2. Bisi', after: '1. Bisi\n2. Ada\n3. Since removed' },
  ]);
  expect(
    details({ action: 'merge', before: [{ name: 'Ada' }, { name: 'ada o' }], after: {} }),
  ).toEqual([{ label: 'Merged', before: 'Ada\nada o', after: 'Ada' }]);
  expect(details({ action: 'reset_votes', before: [1, 2] })).toEqual([
    { label: 'Votes for Sayo', before: '1', after: '0' },
    { label: 'Votes for Kayode', before: '2', after: '0' },
  ]);
});

it('describes a setting, whether it is one value or several', () => {
  const setting = { entity: 'setting', entityId: 'city' };
  expect(details({ ...setting, after: 'Akure' })).toEqual([
    { label: 'City', before: '', after: 'Akure' },
  ]);
  expect(
    details({ entity: 'setting', entityId: 'quiz', before: { perGame: 5 }, after: { perGame: 6 } }),
  ).toEqual([{ label: 'Questions per game', before: '5', after: '6' }]);
});

it('names things that are gone by what the log kept', () => {
  expect(entryName(entry({}), nameOf)).toBe('Ada');
  expect(entryName(entry({ entityId: 'x', before: { term: 'rude' } }), nameOf)).toBe('rude');
  expect(entryName(entry({ entityId: 'x' }), nameOf)).toBe('Something since removed');
});

it('offers each section once', () => {
  const labels = areaOptions.map(({ label }) => label);
  expect(new Set(labels).size).toBe(labels.length);
  expect(sameArea('travel_tab')).toEqual(['travel_tab', 'travel_item']);
  expect(activitySearchSchema.parse({ area: 'nope', page: 'x' })).toEqual({ page: 1 });
});
