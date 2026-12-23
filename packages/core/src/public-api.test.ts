import { describe, expect, it } from 'vitest';
import type { ZodError } from 'zod';
import {
  fieldErrors,
  isPossibleScore,
  joinSchema,
  orderSchema,
  publicApi,
  refusalSchema,
  scoreSchema,
  suggestSongSchema,
  wishSchema,
} from './public-api.ts';

const turnstile = 'token';
const device = '7f1d0a52-7a2c-4d0f-9f0e-6a3f0c1b2d3e';
const id = '01MAFFJ2EHNTKA0Z09JZ8D7SPV';

const problems = ({ error }: { error?: ZodError }) => (error ? fieldErrors(error) : {});

describe('joining', () => {
  const guest = {
    name: ' Ada ',
    phone: '0803 123 4567',
    partySize: 2,
    fromCity: 'Lagos',
    whatsappOptIn: true,
    turnstile,
  };

  it('tidies the name and number', () => {
    expect(joinSchema.parse(guest)).toMatchObject({ name: 'Ada', phone: '+2348031234567' });
  });

  it('needs a number only for WhatsApp updates', () => {
    expect(joinSchema.parse({ ...guest, phone: '', whatsappOptIn: false }).phone).toBeNull();
    expect(problems(joinSchema.safeParse({ ...guest, phone: '' }))).toEqual({
      phone: 'We need your number to send WhatsApp updates',
    });
  });

  it.each([
    [{ name: '  ' }, 'name'],
    [{ phone: '0803' }, 'phone'],
    [{ partySize: 0 }, 'partySize'],
    [{ partySize: 2.5 }, 'partySize'],
    [{ fromCity: '' }, 'fromCity'],
    [{ turnstile: '' }, 'turnstile'],
  ])('refuses %o', (change, field) => {
    const result = joinSchema.safeParse({ ...guest, ...change });
    expect(Object.keys(problems(result))).toEqual([field]);
  });
});

it('always needs a number for an order', () => {
  const order = { packageId: id, qty: 1, name: 'Ada', phone: '', turnstile };
  expect(problems(orderSchema.safeParse(order))).toEqual({ phone: 'Enter your number' });
  expect(orderSchema.parse({ ...order, phone: '+447700900123' }).phone).toBe('+447700900123');
});

it('keeps wishes to 500 characters', () => {
  const wish = (length: number) => ({ name: 'Ada', message: 'a'.repeat(length), turnstile });
  expect(wishSchema.safeParse(wish(500)).success).toBe(true);
  expect(wishSchema.safeParse(wish(501)).success).toBe(false);
});

it('lets a guest leave out the artist', () => {
  const song = { title: 'Ada Ada', artist: ' ', suggestedBy: '', device, turnstile };
  expect(suggestSongSchema.parse(song).artist).toBe('Unknown artist');
});

it.each([
  ['quiz', 5, true],
  ['quiz', 6, false],
  ['quiz', -1, false],
  ['puzzle', 7, false],
  ['puzzle', 8, true],
  ['memory', 9, false],
  ['memory', 10, true],
  ['memory', 3601, false],
] as const)('knows whether %s can give %i', (game, value, possible) => {
  expect(isPossibleScore(game, value, 5)).toBe(possible);
});

it('refuses a forged score or device', () => {
  const score = { game: 'puzzle', nickname: 'Ada', value: 12, device, turnstile };
  expect(scoreSchema.safeParse(score).success).toBe(true);
  expect(problems(scoreSchema.safeParse({ ...score, value: 1 }))).toHaveProperty('value');
  expect(scoreSchema.safeParse({ ...score, device: 'me' }).success).toBe(false);
});

it('gives every call its own address, and a bot check on every write', () => {
  const calls = Object.values(publicApi);
  const addresses = calls.map(({ method, path }) => `${method} ${path}`);
  expect(new Set(addresses).size).toBe(addresses.length);
  for (const { method, path, input } of calls) {
    expect('turnstile' in input.shape, path).toBe(method === 'POST');
  }
});

it('drops anything a guest shouldn’t see', () => {
  const row = { id, name: 'Ada', message: 'Congrats', createdAt: '2027-01-01T00:00:00.000Z' };
  const sent = publicApi.wishes.output.parse({
    wishes: [{ ...row, ipHash: 'secret', flagged: true, status: 'approved' }],
    hasMore: false,
  });
  expect(sent.wishes).toEqual([row]);
});

it('knows its own refusals', () => {
  expect(refusalSchema.safeParse({ error: 'soldOut' }).success).toBe(true);
  expect(refusalSchema.safeParse({ error: 'other' }).success).toBe(false);
});
