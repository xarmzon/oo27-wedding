import { describe, expect, it } from 'vitest';
import seed from '../../../docs/seed/seed.json' with { type: 'json' };
import { type SettingsGroup, saveSettingsSchema, toForms, toValues } from './settings.ts';

const forms = toForms({
  ...seed.settings,
  signup: { fromOptions: seed.signup.fromOptions, maxParty: seed.signup.maxParty },
});
const parse = (group: SettingsGroup, change = {}) =>
  saveSettingsSchema.safeParse({ group, form: { ...forms[group], ...change } });
const errors = (group: SettingsGroup, change = {}) =>
  parse(group, change).error?.issues.map(({ message }) => message);
const values = (group: SettingsGroup, change = {}) => {
  const { data, error } = parse(group, change);
  if (!data) throw error;
  return toValues(data);
};

it('accepts every setting in the approved design', () => {
  for (const group of Object.keys(forms) as SettingsGroup[])
    expect(errors(group), group).toBeUndefined();
});

it('gives back the same times it was given', () => {
  expect(forms.wedding).toMatchObject({ day: '2027-06-26', time: '10:00', venue: '' });
  expect(values('wedding')).toMatchObject({
    weddingDateTime: '2027-06-26T09:00:00.000Z',
    venue: null,
  });
  expect(forms.asoEbi.day).toBe('2027-03-31');
  expect(values('asoEbi').asoEbiDeadline).toBe('2027-03-31T22:59:59.000Z');
});

it('starts empty when nothing is saved', () => {
  expect(toForms({}).wedding).toMatchObject({ day: '', time: '', city: '', venueVisible: false });
  expect(toForms({}).signups.fromOptions).toEqual([]);
});

describe('refuses', () => {
  it.each([
    ['a shown venue without a name', 'wedding', { venueVisible: true }],
    ['a link that isn’t secure', 'onTheDay', { streamUrl: 'http://youtube.com/live' }],
    ['a link that runs code', 'onTheDay', { streamUrl: 'javascript:alert(1)' }],
    ['a short account number', 'gifts', { accountNumber: '01234' }],
    ['a word it can’t fill in', 'asoEbi', { message: 'Hi {nmae}' }],
    ['a share message without the link', 'sharing', { shareText: 'Come!' }],
    ['the same place twice', 'signups', { fromOptions: ['Lagos', 'lagos'] }],
  ] as const)('%s', (_, group, change) => {
    expect(errors(group, change)).toHaveLength(1);
  });
});

it('tidies an account number', () => {
  expect(values('gifts', { accountNumber: '0123 456-789' }).bank).toMatchObject({
    accountNumber: '0123456789',
  });
});
