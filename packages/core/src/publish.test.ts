import { expect, it } from 'vitest';
import { publishState } from './publish.ts';

const startedAt = '2027-01-10T10:00:00.000Z';
const at = (minutes: number) => Date.parse(startedAt) + minutes * 60_000;

it('knows a publish arrived from the date of the live content', () => {
  expect(publishState(startedAt, null, at(1))).toBe('building');
  expect(publishState(startedAt, '2027-01-10T09:59:00.000Z', at(1))).toBe('building');
  expect(publishState(startedAt, '2027-01-10T10:01:00.000Z', at(2))).toBe('live');
  expect(publishState(startedAt, '2027-01-10T09:59:00.000Z', at(11))).toBe('late');
});
