import { type SettingsGroup, saveSettingsSchema } from '@oo27/core/settings';
import { type Db, schema } from '@oo27/db';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { paymentDetails } from './aso-orders.ts';
import { getSettings, saveSettings } from './settings.ts';
import { createTestDb } from './test-db.ts';

const { auditLog, settings } = schema;
const actor = 'kayode@example.com';

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([db.delete(settings), db.delete(auditLog)]);
  await db.insert(settings).values([
    { key: 'weddingDateTime', value: '2027-06-26T10:00:00+01:00' },
    { key: 'city', value: 'Akure' },
    { key: 'venueVisible', value: false },
    { key: 'invitationReleased', value: false },
    {
      key: 'bank',
      value: { accountName: 'A', bankName: 'B', accountNumber: '0123456789', visible: true },
    },
  ]);
});

async function save(group: SettingsGroup, change = {}) {
  const forms = await getSettings(db);
  const form = { ...forms[group], ...change };
  await saveSettings(db, actor, saveSettingsSchema.parse({ group, form }));
}
const changed = async () => (await db.select().from(auditLog)).map(({ entityId }) => entityId);

it('saves and records only what changed', async () => {
  await save('wedding');
  await save('gifts');
  expect(await changed()).toEqual([]);

  await save('wedding', { venue: 'The Dome', venueVisible: true });
  expect((await changed()).sort()).toEqual(['venue', 'venueVisible']);
  expect((await getSettings(db)).wedding).toMatchObject({ venue: 'The Dome', time: '10:00' });
});

it('removes a setting that is cleared', async () => {
  await save('wedding', { venue: 'The Dome' });
  await save('wedding', { venue: '' });
  expect((await getSettings(db)).wedding.venue).toBe('');
  const keys = (await db.select().from(settings)).map(({ key }) => key);
  expect(keys).not.toContain('venue');
});

it('changes the aso-ebi payment message', async () => {
  await save('asoEbi', { day: '2027-04-10', message: 'Hi {name}' });
  await save('gifts', { bankName: 'GT Bank' });
  expect(await paymentDetails(db)).toEqual({
    deadline: '2027-04-10T22:59:59.000Z',
    message: 'Hi {name}',
    bank: 'GT Bank, 0123456789, A',
  });
});
