import { describe, expect, it } from 'vitest';
import { signupFormSchema, signupSearchSchema } from './signups.ts';

describe('signupSearchSchema', () => {
  it('starts with the newest sign-ups', () => {
    expect(signupSearchSchema.parse({})).toEqual({ sort: 'date', dir: 'desc', page: 1 });
  });

  it('ignores nonsense instead of failing', () => {
    const search = { status: 'maybe', page: -4, sort: 'phone', q: 803 };
    expect(signupSearchSchema.parse(search)).toMatchObject({ q: '803', page: 1, sort: 'date' });
  });
});

describe('signupFormSchema', () => {
  const guest = {
    name: 'Ada',
    phone: '0803 123 4567',
    partySize: 2,
    fromCity: 'Lagos',
    whatsappOptIn: true,
    status: 'interested',
    adminNote: '',
  };
  it.each([
    [{}, true],
    [{ phone: '', whatsappOptIn: false }, true],
    [{ phone: '' }, false],
    [{ phone: '0803' }, false],
    [{ partySize: 0 }, false],
    [{ partySize: Number.NaN }, false],
    [{ name: '  ' }, false],
  ])('%o is valid: %s', (change, valid) => {
    expect(signupFormSchema.safeParse({ ...guest, ...change }).success).toBe(valid);
  });
});
