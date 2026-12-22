import { signupSearchSchema } from '@oo27/core/signups';
import { type Db, schema } from '@oo27/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  exportSignups,
  findDuplicates,
  listSignups,
  mergeSignups,
  removeSignups,
  restoreSignups,
  setSignupStatus,
  updateSignup,
  whatsappNumbers,
} from './signups.ts';
import { createTestDb } from './test-db.ts';

const { signups, asoOrders, asoPackages, auditLog } = schema;
const actor = 'kayode@example.com';
const search = (values: object = {}) => signupSearchSchema.parse(values);

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());

const guest = (name: string, values: Partial<typeof signups.$inferInsert> = {}) => ({
  name,
  partySize: 2,
  fromCity: 'Lagos',
  ...values,
});

async function add(...guests: (typeof signups.$inferInsert)[]) {
  const rows = await db
    .insert(signups)
    .values(guests.map((row, i) => ({ createdAt: `2027-01-0${i + 1}T10:00:00.000Z`, ...row })))
    .returning({ id: signups.id });
  return rows.map(({ id }) => id);
}
const names = async (values: object = {}) =>
  (await listSignups(db, search(values))).rows.map(({ name }) => name);
const actions = async () => (await db.select().from(auditLog)).map(({ action }) => action);

beforeEach(async () => {
  await db.batch([db.delete(asoOrders), db.delete(signups), db.delete(auditLog)]);
});

describe('listSignups', () => {
  beforeEach(() =>
    add(
      guest('Ada', { phoneE164: '+2348031234567', whatsappOptIn: true, partySize: 1 }),
      guest('bola', {
        phoneE164: '+2348050000070',
        fromCity: 'Ibadan',
        status: 'confirmed',
        partySize: 4,
      }),
      guest('100% Chidi', { partySize: 3 }),
    ),
  );

  it.each([
    [{}, ['100% Chidi', 'bola', 'Ada']],
    [{ sort: 'name', dir: 'asc' }, ['100% Chidi', 'Ada', 'bola']],
    [{ sort: 'party', dir: 'desc' }, ['bola', '100% Chidi', 'Ada']],
    [{ q: 'AD' }, ['Ada']],
    [{ q: '0803 123' }, ['Ada']],
    [{ q: '4567' }, ['Ada']],
    [{ q: '0070' }, ['bola']],
    [{ q: '%' }, ['100% Chidi']],
    [{ city: 'Ibadan' }, ['bola']],
    [{ status: 'confirmed' }, ['bola']],
    [{ whatsapp: 'yes' }, ['Ada']],
    [{ page: 2 }, []],
  ])('%o finds %o', async (values, expected) => {
    expect(await names(values)).toEqual(expected);
  });

  it('counts every match, not only this page', async () => {
    const result = await listSignups(db, search({ city: 'Lagos', page: 2 }));
    expect(result).toMatchObject({ guests: 2, people: 4, cities: ['Ibadan', 'Lagos'] });
    expect(await listSignups(db, search({ q: 'nobody' }))).toMatchObject({ guests: 0, people: 0 });
  });
});

describe('duplicates', () => {
  it('flags the same phone, or the same name and city', async () => {
    const [ada] = await add(
      guest('Ada', { phoneE164: '+2348031234567' }),
      guest('Ada O', { phoneE164: '+2348031234567', fromCity: 'Abuja' }),
      guest(' ADA '),
      guest('Ada', { fromCity: 'Ibadan' }),
      guest('Bola'),
    );
    const { rows } = await listSignups(db, search({ dir: 'asc' }));
    expect(rows.map((row) => row.hasDuplicate)).toEqual([true, true, true, false, false]);
    expect((await findDuplicates(db, ada ?? '')).map(({ name }) => name)).toEqual([
      ' ADA ',
      'Ada O',
      'Ada',
    ]);
  });

  it('merges into the newest and moves aso-ebi orders over', async () => {
    const [old, newest] = await add(
      guest('Ada', {
        phoneE164: '+2348031234567',
        status: 'confirmed',
        adminNote: 'Aunty',
        partySize: 5,
      }),
      guest('Ada', { partySize: 2, adminNote: 'Vegetarian' }),
    );
    const [pack] = await db
      .insert(asoPackages)
      .values({ name: 'Set', description: '', priceKobo: 100, swatches: [] })
      .returning();
    await db.insert(asoOrders).values({
      signupId: old,
      name: 'Ada',
      phoneE164: '+2348031234567',
      packageId: pack?.id ?? '',
      qty: 1,
      unitPriceKobo: 100,
      totalKobo: 100,
    });

    await mergeSignups(db, actor, [old ?? '', newest ?? '']);

    const { rows } = await listSignups(db, search());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: newest,
      partySize: 2,
      phoneE164: '+2348031234567',
      status: 'confirmed',
      adminNote: 'Vegetarian\nAunty',
      hasDuplicate: false,
    });
    expect((await db.select().from(asoOrders))[0]?.signupId).toBe(newest);
    expect(await actions()).toEqual(['merge']);
  });
});

describe('changes', () => {
  it('saves an edit, tidies the phone number and records both versions', async () => {
    const [id = ''] = await add(guest('Ada'));
    const form = {
      name: 'Ada Obi',
      phone: '0803 123 4567',
      partySize: 3,
      fromCity: 'Akure',
      whatsappOptIn: true,
      status: 'invited' as const,
      adminNote: '',
    };
    expect(await updateSignup(db, actor, id, form)).toBe(true);
    const [row] = await db.select().from(signups).where(eq(signups.id, id));
    expect(row).toMatchObject({ name: 'Ada Obi', phoneE164: '+2348031234567', adminNote: null });
    const [entry] = await db.select().from(auditLog);
    expect(entry).toMatchObject({
      actorEmail: actor,
      action: 'update',
      entityId: id,
      before: { name: 'Ada' },
      after: { name: 'Ada Obi' },
    });
    await removeSignups(db, actor, [id]);
    expect(await updateSignup(db, actor, id, form)).toBe(false);
  });

  it('records a status change only for guests it changes', async () => {
    const ids = await add(guest('Ada'), guest('Bola', { status: 'invited' }));
    await setSignupStatus(db, actor, ids, 'invited');
    await setSignupStatus(db, actor, ids, 'invited');
    expect(await names({ status: 'invited' })).toHaveLength(2);
    expect(await actions()).toEqual(['status']);
  });

  it('handles a full page of guests at once', async () => {
    const ids = [];
    for (let i = 0; i < 5; i++) {
      ids.push(...(await add(...Array.from({ length: 9 }, (_, n) => guest(`Guest ${i}-${n}`)))));
    }
    ids.push(...(await add(...Array.from({ length: 5 }, (_, n) => guest(`Last ${n}`)))));
    await setSignupStatus(db, actor, ids, 'confirmed');
    expect((await listSignups(db, search({ status: 'confirmed' }))).guests).toBe(50);
  });

  it('brings deleted guests back', async () => {
    const [ada = ''] = await add(guest('Ada'), guest('Bola'));
    await removeSignups(db, actor, [ada]);
    expect(await names()).toEqual(['Bola']);
    await restoreSignups(db, actor, [ada]);
    expect(await names()).toEqual(['Bola', 'Ada']);
    expect(await actions()).toEqual(['delete', 'restore']);
  });
});

describe('taking the list elsewhere', () => {
  it('exports the filtered or the chosen guests', async () => {
    const [ada = ''] = await add(
      guest('Ada', { phoneE164: '+2348031234567', whatsappOptIn: true }),
      guest('Bola', { fromCity: 'Ibadan' }),
    );
    const line = 'Ada,0803 123 4567,2,Lagos,Yes,interested,,"1 Jan 2027, 11:00"';
    expect((await exportSignups(db, search({ city: 'Lagos' }))).split('\r\n')[1]).toBe(line);
    expect((await exportSignups(db, search(), [ada])).trim().split('\r\n')).toHaveLength(2);
  });

  it('gives only the numbers of guests who agreed to WhatsApp, once each', async () => {
    await add(
      guest('Ada', { phoneE164: '+2348031234567', whatsappOptIn: true }),
      guest('Ada again', { phoneE164: '+2348031234567', whatsappOptIn: true }),
      guest('Bola', { phoneE164: '+2348030000000' }),
    );
    expect(await whatsappNumbers(db, search())).toEqual(['+2348031234567']);
  });
});
