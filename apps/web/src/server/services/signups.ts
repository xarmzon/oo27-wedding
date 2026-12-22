import { toCsv } from '@oo27/core/csv';
import type { SignupStatus } from '@oo27/core/enums';
import { formatPhone, normalisePhone } from '@oo27/core/phone';
import { SIGNUPS_PER_PAGE, type SignupForm, type SignupSearch } from '@oo27/core/signups';
import { formatDayAndTime } from '@oo27/core/time';
import { type Db, schema } from '@oo27/db';
import { and, asc, count, desc, eq, inArray, isNull, or, type SQL, sql, sum } from 'drizzle-orm';
import { audit } from './audit.ts';

const { signups, asoOrders } = schema;

const columns = {
  id: signups.id,
  name: signups.name,
  phoneE164: signups.phoneE164,
  partySize: signups.partySize,
  fromCity: signups.fromCity,
  whatsappOptIn: signups.whatsappOptIn,
  status: signups.status,
  adminNote: signups.adminNote,
  createdAt: signups.createdAt,
};

const hasDuplicate = sql<number>`exists (
  select 1 from signups d
  where d.id <> signups.id and d.deleted_at is null and (
    d.phone_e164 = signups.phone_e164
    or (d.from_city = signups.from_city and lower(trim(d.name)) = lower(trim(signups.name)))
  )
)`.mapWith(Boolean);

const contains = (column: typeof signups.name | typeof signups.phoneE164, text: string) =>
  sql`${column} like ${`%${text.replace(/[\\%_]/g, '\\$&')}%`} escape '\\'`;

function matching({ q, city, status, whatsapp }: SignupSearch): SQL | undefined {
  // People search for 0803…, but numbers are stored as +234803….
  const digits = q?.replace(/\D/g, '').replace(/^0/, '');
  return and(
    isNull(signups.deletedAt),
    q
      ? or(
          contains(signups.name, q),
          digits && digits.length >= 3 ? contains(signups.phoneE164, digits) : undefined,
        )
      : undefined,
    city ? eq(signups.fromCity, city) : undefined,
    status ? eq(signups.status, status) : undefined,
    whatsapp ? eq(signups.whatsappOptIn, whatsapp === 'yes') : undefined,
  );
}

function order({ sort, dir }: SignupSearch) {
  const by = {
    date: signups.createdAt,
    name: sql`${signups.name} collate nocase`,
    party: signups.partySize,
  }[sort];
  // The ID settles ties, so a guest can't show up on two pages.
  return [dir === 'asc' ? asc(by) : desc(by), desc(signups.id)];
}

export async function listSignups(db: Db, search: SignupSearch) {
  const where = matching(search);
  const [rows, totals, cities] = await db.batch([
    db
      .select({ ...columns, hasDuplicate })
      .from(signups)
      .where(where)
      .orderBy(...order(search))
      .limit(SIGNUPS_PER_PAGE)
      .offset((search.page - 1) * SIGNUPS_PER_PAGE),
    db
      .select({ guests: count(), people: sum(signups.partySize).mapWith(Number) })
      .from(signups)
      .where(where),
    db
      .selectDistinct({ city: signups.fromCity })
      .from(signups)
      .where(isNull(signups.deletedAt))
      .orderBy(asc(signups.fromCity)),
  ]);
  return {
    rows,
    guests: totals[0]?.guests ?? 0,
    people: totals[0]?.people ?? 0,
    cities: cities.map(({ city }) => city),
  };
}
export type SignupRow = Awaited<ReturnType<typeof listSignups>>['rows'][number];

const active = (ids: string[]) => and(inArray(signups.id, ids), isNull(signups.deletedAt));

const find = (db: Db, where: SQL | undefined) =>
  db.select(columns).from(signups).where(where).orderBy(desc(signups.createdAt), desc(signups.id));

export async function updateSignup(db: Db, actor: string, id: string, form: SignupForm) {
  const [before] = await find(db, active([id]));
  if (!before) return false;
  const { phone, adminNote, ...rest } = form;
  const after = { ...rest, phoneE164: normalisePhone(phone), adminNote: adminNote || null };
  await db.batch([
    db.update(signups).set(after).where(eq(signups.id, id)),
    audit(db, { actor, action: 'update', entity: 'signup', entityId: id, before, after }),
  ]);
  return true;
}

export async function setSignupStatus(db: Db, actor: string, ids: string[], status: SignupStatus) {
  const before = (await find(db, active(ids))).filter((guest) => guest.status !== status);
  if (before.length === 0) return;
  const changed = before.map(({ id }) => id);
  await db.batch([
    db.update(signups).set({ status }).where(active(changed)),
    ...before.map((guest) =>
      audit(db, {
        actor,
        action: 'status',
        entity: 'signup',
        entityId: guest.id,
        before: { status: guest.status },
        after: { status },
      }),
    ),
  ]);
}

export async function removeSignups(db: Db, actor: string, ids: string[]) {
  const before = await find(db, active(ids));
  await db.batch([
    db.update(signups).set({ deletedAt: new Date().toISOString() }).where(active(ids)),
    ...before.map((guest) =>
      audit(db, { actor, action: 'delete', entity: 'signup', entityId: guest.id, before: guest }),
    ),
  ]);
}

export async function restoreSignups(db: Db, actor: string, ids: string[]) {
  await db.batch([
    db.update(signups).set({ deletedAt: null }).where(inArray(signups.id, ids)),
    ...ids.map((id) => audit(db, { actor, action: 'restore', entity: 'signup', entityId: id })),
  ]);
}

export async function findDuplicates(db: Db, id: string) {
  const [guest] = await find(db, active([id]));
  if (!guest) return [];
  return find(
    db,
    and(
      isNull(signups.deletedAt),
      or(
        eq(signups.id, id),
        guest.phoneE164 ? eq(signups.phoneE164, guest.phoneE164) : undefined,
        and(
          eq(signups.fromCity, guest.fromCity),
          sql`lower(trim(${signups.name})) = lower(trim(${guest.name}))`,
        ),
      ),
    ),
  );
}

/**
 * Keeps the newest sign-up and removes the others. The older ones only fill gaps: a phone number,
 * a status we had already set, and our notes. Party sizes are never added together.
 */
export async function mergeSignups(db: Db, actor: string, ids: string[]) {
  const guests = await find(db, active(ids));
  const [newest, ...older] = guests;
  if (!newest || older.length === 0) return;

  const kept = {
    phoneE164: guests.find((guest) => guest.phoneE164)?.phoneE164 ?? null,
    status: guests.find((guest) => guest.status !== 'interested')?.status ?? newest.status,
    adminNote:
      [...new Set(guests.map((guest) => guest.adminNote).filter(Boolean))].join('\n') || null,
  };
  const removed = older.map(({ id }) => id);
  await db.batch([
    db.update(signups).set(kept).where(eq(signups.id, newest.id)),
    db.update(asoOrders).set({ signupId: newest.id }).where(inArray(asoOrders.signupId, removed)),
    db.update(signups).set({ deletedAt: new Date().toISOString() }).where(active(removed)),
    audit(db, {
      actor,
      action: 'merge',
      entity: 'signup',
      entityId: newest.id,
      before: guests,
      after: { ...newest, ...kept },
    }),
  ]);
}

const chosen = (search: SignupSearch, ids?: string[]) => (ids ? active(ids) : matching(search));

export async function exportSignups(db: Db, search: SignupSearch, ids?: string[]) {
  const guests = await db
    .select(columns)
    .from(signups)
    .where(chosen(search, ids))
    .orderBy(...order(search));
  return toCsv(
    ['Name', 'Phone', 'People', 'Coming from', 'WhatsApp updates', 'Status', 'Note', 'Signed up'],
    guests.map((guest) => [
      guest.name,
      guest.phoneE164 && formatPhone(guest.phoneE164),
      guest.partySize,
      guest.fromCity,
      guest.whatsappOptIn ? 'Yes' : 'No',
      guest.status,
      guest.adminNote,
      formatDayAndTime(guest.createdAt),
    ]),
  );
}

export async function whatsappNumbers(db: Db, search: SignupSearch, ids?: string[]) {
  const guests = await db
    .selectDistinct({ phone: signups.phoneE164 })
    .from(signups)
    .where(and(chosen(search, ids), eq(signups.whatsappOptIn, true)));
  return guests.flatMap(({ phone }) => phone ?? []);
}
