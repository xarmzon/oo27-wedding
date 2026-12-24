import { type Db, schema } from '@oo27/db';
import { buildSeed } from '@oo27/db/seed';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { publicWrite } from '../public-write.ts';
import { join } from './join.ts';
import { createTestDb } from './test-db.ts';

const { settings, signups } = schema;

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  const test = await createTestDb();
  ({ db, close } = test);
  await test.database.batch(buildSeed({ samples: false }).map((sql) => test.database.prepare(sql)));
  await db.update(settings).set({ value: 22 }).where(eq(settings.key, 'goingCountOffset'));
});
afterAll(() => close());
beforeEach(() => db.delete(signups));
afterEach(() => vi.unstubAllGlobals());

const ada = {
  name: 'Ada Obi',
  phone: '0803 123 4567',
  partySize: 2,
  fromCity: 'Lagos',
  whatsappOptIn: true,
  turnstile: 'token',
};

function setUp({ verdict = { success: true } as object, allowed = true, secret = 'secret' } = {}) {
  const verify = vi.fn(async (_url: string, _init: RequestInit) => Response.json(verdict));
  vi.stubGlobal('fetch', verify);
  const limit = vi.fn(async (_: { key: string }) => ({ success: allowed }));
  const send = async (body: unknown) => {
    const request = new Request('https://example.com/api/signups', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '203.0.113.7' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const guard = { db, limiter: { limit }, turnstileSecret: secret, salt: 'salt' };
    const response = await publicWrite('join', request, guard, join);
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  };
  return { send, verify, limit };
}

it('saves the guest and answers with the new count', async () => {
  const { send, verify, limit } = setUp();
  const { status, body } = await send(ada);
  expect(status).toBe(200);
  expect(body.going).toBe('10–24');

  const [row, ...others] = await db.select().from(signups);
  expect(others).toEqual([]);
  expect(row).toMatchObject({
    id: body.id,
    name: 'Ada Obi',
    phoneE164: '+2348031234567',
    partySize: 2,
    fromCity: 'Lagos',
    whatsappOptIn: true,
    status: 'interested',
  });
  expect(row?.ipHash).toMatch(/^[0-9a-f]{64}$/);
  expect(limit).toHaveBeenCalledWith({ key: row?.ipHash });
  expect(JSON.parse(String(verify.mock.calls[0]?.[1].body))).toEqual({
    secret: 'secret',
    response: 'token',
    remoteip: '203.0.113.7',
  });
});

it('changes the same sign-up, and keeps the status we gave it', async () => {
  const { send } = setUp();
  const { id } = (await send(ada)).body;
  await db.update(signups).set({ status: 'confirmed' });
  const { body } = await send({ ...ada, id, partySize: 4, phone: '', whatsappOptIn: false });
  expect(body).toEqual({ id, going: '25–49' });
  expect(await db.select().from(signups)).toMatchObject([
    { id, partySize: 4, phoneE164: null, status: 'confirmed' },
  ]);
});

it('counts a guest who had said no and signs up again', async () => {
  const { send } = setUp();
  const { id } = (await send(ada)).body;
  await db.update(signups).set({ status: 'declined' });
  expect((await send({ ...ada, id })).body.going).toBe('10–24');
});

it('adds the guest again when their sign-up was removed', async () => {
  const { send } = setUp();
  const { id } = (await send(ada)).body;
  await db.update(signups).set({ deletedAt: 'now' });
  const { body } = await send({ ...ada, id });
  expect(body.id).not.toBe(id);
  expect(body.going).toBe('10–24');
});

it.each([
  [
    'a wrong form',
    {},
    { ...ada, name: '' },
    400,
    { error: 'invalid', fields: { name: 'Enter your name' } },
  ],
  [
    'more people than the couple allow',
    {},
    { ...ada, partySize: 7 },
    400,
    { error: 'invalid', fields: { partySize: 'We can fit up to 6 of you' } },
  ],
  ['a robot', { verdict: { success: false } }, ada, 403, { error: 'robot' }],
  ['too many at once', { allowed: false }, ada, 429, { error: 'tooMany' }],
] as const)('refuses %s and saves nothing', async (_, options, form, status, body) => {
  const { send } = setUp(options);
  expect(await send(form)).toEqual({ status, body });
  expect(await db.select().from(signups)).toEqual([]);
});

it('refuses what isn’t JSON', async () => {
  expect((await setUp().send('nonsense')).status).toBe(400);
});

it.each([
  ['isn’t set', { secret: '' }],
  ['is wrong', { verdict: { success: false, 'error-codes': ['invalid-input-secret'] } }],
])('lets nobody in when our secret %s', async (_, options) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await setUp(options).send(ada)).toEqual({ status: 500, body: { error: 'failed' } });
  expect(log).toHaveBeenCalled();
  log.mockRestore();
});
