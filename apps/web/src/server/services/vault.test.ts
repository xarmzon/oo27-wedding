import { expect, it } from 'vitest';
import { publicVault } from './vault.ts';

const memory = {
  id: 'a',
  n: 2,
  title: 'The night class',
  text: 'Small GLT',
  imageKey: 'content/memory/a.jpg',
  imageAlt: 'In class',
  unlockAt: '2027-01-26T00:00:00+01:00',
};
const at = (iso: string) => publicVault([memory], new Date(iso));

it('says only when a locked memory opens', () => {
  expect(at('2027-01-25T22:59:59Z')).toEqual([
    { n: 2, unlockAt: memory.unlockAt, opens: '26 Jan', memory: null },
  ]);
});

it('gives all of an open one', () => {
  expect(at('2027-01-25T23:00:00Z')[0]?.memory).toEqual({
    n: 2,
    title: 'The night class',
    text: 'Small GLT',
    imageKey: 'content/memory/a.jpg',
    imageAlt: 'In class',
  });
});
