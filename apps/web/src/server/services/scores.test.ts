import type { PublicOutput } from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { publicRead } from '../public-read.ts';
import { publicWrite } from '../public-write.ts';
import { getScores, sendScore } from './scores.ts';
import { createTestDb } from './test-db.ts';

const { bannedTerms, scores, settings } = schema;

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(settings).values({ key: 'quiz', value: { perGame: 5 } });
  await db.insert(bannedTerms).values({ term: 'rude' });
});
afterAll(() => close());
beforeEach(() => db.delete(scores));
afterEach(() => vi.unstubAllGlobals());

const phoneA = '7f1d3c1e-3a0b-4c55-9a55-0d8f0f4b7a01';
const phoneB = '7f1d3c1e-3a0b-4c55-9a55-0d8f0f4b7a02';
const hash = async (text: string) => `hash of ${text}`;
const start = Date.parse('2027-01-01T10:00:00.000Z');

let minutes = 0;
const play = (nickname: string, value: number, device = phoneA, game: 'quiz' | 'memory' = 'quiz') =>
  sendScore(
    db,
    { game, nickname, value, device, turnstile: 'token' },
    'ip',
    hash,
    new Date(start + minutes++ * 60_000),
  );
const board = async (game: 'quiz' | 'memory' = 'quiz') =>
  (await getScores(db, game)).scores.map(({ nickname, value }) => `${nickname} ${value}`);

it('ranks each player once, with their best', async () => {
  expect((await play('Tolu', 3)).place).toBe(1);
  expect((await play('Dami', 4, phoneB)).place).toBe(1);
  expect((await play('tolu', 5)).place).toBe(1);
  expect((await play('Tolu', 2)).place).toBe(1);
  // Someone else on the same phone.
  expect((await play('Mum', 4)).place).toBe(3);
  expect(await board()).toEqual(['tolu 5', 'Dami 4', 'Mum 4']);
});

it('puts the fastest first in the memory game, and keeps ten', async () => {
  for (let i = 0; i < 11; i++) await play(`Guest ${i}`, 60 - i, phoneA, 'memory');
  expect((await play('Slow', 300, phoneB, 'memory')).place).toBeNull();
  const top = await board('memory');
  expect(top).toHaveLength(10);
  expect(top[0]).toBe('Guest 10 50');
  expect(await board('quiz')).toEqual([]);
});

it('hides a banned nickname, and doesn’t say so', async () => {
  expect(await play('So rude', 5)).toEqual({ id: expect.any(String), place: null });
  expect(await board()).toEqual([]);
});

it('takes one score a minute from each player in each game, and only a possible one', async () => {
  const first = await play('Tolu', 3);
  minutes -= 0.5;
  await expect(play('Tolu', 4)).rejects.toMatchObject({ reason: 'tooMany' });
  await play('Tolu', 40, phoneA, 'memory');
  // Someone else who plays right after, on the same phone or another.
  await play('Mum', 4);
  await play('Dami', 4, phoneB);
  await expect(play('Tolu', 6)).rejects.toMatchObject({ reason: 'invalid' });
  minutes += 1;
  // The answer names the best score, which the board shows.
  expect((await play('Tolu', 1)).id).toBe(first.id);
});

it('answers over the network without anything that identifies a phone', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ success: true }));
  const send = (body: object) =>
    publicWrite(
      'sendScore',
      new Request('https://example.com/api/scores', { method: 'POST', body: JSON.stringify(body) }),
      { db, limiter: { limit: async () => ({ success: true }) }, turnstileSecret: 's', salt: 'x' },
      sendScore,
    );
  const score = { game: 'puzzle', nickname: ' Tolu ', value: 9, device: phoneA, turnstile: 't' };
  expect(await (await send(score)).json()).toMatchObject({ place: 1 });
  expect((await send({ ...score, value: 7 })).status).toBe(400);
  const [row] = await db.select().from(scores);
  expect(row?.voterHash).not.toContain(phoneA);

  const ask = (query: string) =>
    publicRead('scores', new Request(`https://example.com/api/scores${query}`), ({ game }) =>
      getScores(db, game),
    );
  const answer = (await (await ask('?game=puzzle')).json()) as PublicOutput<'scores'>;
  expect(answer).toEqual({ scores: [{ id: row?.id, nickname: 'Tolu', value: 9 }] });
  expect((await ask('?game=chess')).status).toBe(400);
});
