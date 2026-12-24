import { goingRange } from '@oo27/core/going';
import type { PublicData, PublicOutput } from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { Refused } from '../public-write.ts';
import { peopleComing } from './live.ts';

const { settings, signups } = schema;

/** Adds a sign-up. With the ID of an earlier one, that one changes instead. */
export async function join(
  db: Db,
  { id, phone, name, partySize, fromCity, whatsappOptIn }: PublicData<'join'>,
  ipHash: string,
): Promise<PublicOutput<'join'>> {
  const rows = await db
    .select({ key: settings.key, value: settings.value })
    .from(settings)
    .where(inArray(settings.key, ['signup', 'goingCountOffset']));
  const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]));

  const { maxParty } = (values.signup ?? {}) as { maxParty?: number };
  if (maxParty && partySize > maxParty) {
    throw new Refused('invalid', { partySize: `We can fit up to ${maxParty} of you` });
  }

  const guest = { name, phoneE164: phone, partySize, fromCity, whatsappOptIn, ipHash };
  const [changed] = id
    ? await db
        .update(signups)
        // Someone who said no and signs up again is coming after all.
        .set({
          ...guest,
          status: sql`case ${signups.status} when 'declined' then 'interested' else ${signups.status} end`,
        })
        .where(and(eq(signups.id, id), isNull(signups.deletedAt)))
        .returning({ id: signups.id })
    : [];
  const [saved] = changed
    ? [changed]
    : await db.insert(signups).values(guest).returning({ id: signups.id });
  if (!saved) throw new Error('The sign-up was not saved');

  const [people] = await peopleComing(db);
  return {
    id: saved.id,
    going: goingRange((people?.total ?? 0) + (Number(values.goingCountOffset) || 0)),
  };
}
