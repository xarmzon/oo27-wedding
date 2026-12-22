import type { Game, ModerationStatus } from '@oo27/core/enums';
import {
  hasBannedTerm,
  LEADERBOARD_SIZE,
  type ModerationModes,
  moderationModesSchema,
  REVIEWS_PER_PAGE,
  type ReviewKind,
  type ReviewSearch,
  type SongForm,
} from '@oo27/core/moderation';
import { type Db, schema } from '@oo27/db';
import { and, asc, count, desc, eq, inArray, isNull, min, ne, notInArray, sql } from 'drizzle-orm';
import { audit } from './audit.ts';

const { bannedTerms, scores, settings, songs, songVotes, wishes } = schema;

const tables = { wishes, songs };
const entities = { wishes: 'wish', songs: 'song' } as const;

const pageOf = ({ page }: ReviewSearch) => (page - 1) * REVIEWS_PER_PAGE;

export async function listWishes(db: Db, search: ReviewSearch) {
  return db
    .select({
      id: wishes.id,
      name: wishes.name,
      message: wishes.message,
      status: wishes.status,
      flagged: wishes.flagged,
      createdAt: wishes.createdAt,
    })
    .from(wishes)
    .where(and(isNull(wishes.deletedAt), eq(wishes.status, search.status)))
    .orderBy(desc(wishes.flagged), desc(wishes.createdAt), desc(wishes.id))
    .limit(REVIEWS_PER_PAGE)
    .offset(pageOf(search));
}

export async function listSongs(db: Db, search: ReviewSearch) {
  return db
    .select({
      id: songs.id,
      title: songs.title,
      artist: songs.artist,
      suggestedBy: songs.suggestedBy,
      votes: songs.votes,
      status: songs.status,
      flagged: songs.flagged,
      createdAt: songs.createdAt,
    })
    .from(songs)
    .where(and(isNull(songs.deletedAt), eq(songs.status, search.status)))
    .orderBy(desc(songs.flagged), desc(songs.votes), desc(songs.createdAt), desc(songs.id))
    .limit(REVIEWS_PER_PAGE)
    .offset(pageOf(search));
}

export async function countReviews(db: Db) {
  const counts = (table: typeof wishes | typeof songs) =>
    db
      .select({ status: table.status, total: count() })
      .from(table)
      .where(isNull(table.deletedAt))
      .groupBy(table.status);
  const [wishRows, songRows] = await db.batch([counts(wishes), counts(songs)]);
  const byStatus = (rows: typeof wishRows) => {
    const total = (status: ModerationStatus) =>
      rows.find((row) => row.status === status)?.total ?? 0;
    return { pending: total('pending'), approved: total('approved'), hidden: total('hidden') };
  };
  return { wishes: byStatus(wishRows), songs: byStatus(songRows) };
}

export async function setReviewStatus(
  db: Db,
  actor: string,
  { kind, ids, status }: { kind: ReviewKind; ids: string[]; status: ModerationStatus },
) {
  const table = tables[kind];
  const changing = and(inArray(table.id, ids), isNull(table.deletedAt), ne(table.status, status));
  const before = await db
    .select({ id: table.id, status: table.status })
    .from(table)
    .where(changing);
  if (before.length === 0) return;
  await db.batch([
    db.update(table).set({ status }).where(changing),
    ...before.map((row) =>
      audit(db, {
        actor,
        action: 'status',
        entity: entities[kind],
        entityId: row.id,
        before: { status: row.status },
        after: { status },
      }),
    ),
  ]);
}

export async function updateSong(db: Db, actor: string, id: string, form: SongForm) {
  const active = and(eq(songs.id, id), isNull(songs.deletedAt));
  const [before] = await db
    .select({ title: songs.title, artist: songs.artist })
    .from(songs)
    .where(active);
  if (!before) return false;
  await db.batch([
    db.update(songs).set(form).where(active),
    audit(db, { actor, action: 'update', entity: 'song', entityId: id, before, after: form }),
  ]);
  return true;
}

/** Moves every vote to one song. Someone who voted for two of them still counts once. */
export async function mergeSongs(db: Db, actor: string, keep: string, ids: string[]) {
  const before = await db
    .select({
      id: songs.id,
      title: songs.title,
      artist: songs.artist,
      votes: songs.votes,
      status: songs.status,
    })
    .from(songs)
    .where(and(inArray(songs.id, ids), isNull(songs.deletedAt)));
  const removed = before.map(({ id }) => id).filter((id) => id !== keep);
  if (removed.length === 0 || removed.length === before.length) return false;

  const status = before.some((song) => song.status === 'approved') ? 'approved' : undefined;
  const fromRemoved = inArray(songVotes.songId, removed);
  const alreadyCounted = db
    .select({ voterHash: songVotes.voterHash })
    .from(songVotes)
    .where(eq(songVotes.songId, keep));
  const onePerVoter = db
    .select({ id: min(songVotes.id) })
    .from(songVotes)
    .where(fromRemoved)
    .groupBy(songVotes.voterHash);
  await db.batch([
    db.delete(songVotes).where(and(fromRemoved, inArray(songVotes.voterHash, alreadyCounted))),
    db.delete(songVotes).where(and(fromRemoved, notInArray(songVotes.id, onePerVoter))),
    db.update(songVotes).set({ songId: keep }).where(fromRemoved),
    db
      .update(songs)
      .set({
        status,
        votes: sql`(select count(*) from ${songVotes} where ${songVotes.songId} = ${keep})`,
      })
      .where(eq(songs.id, keep)),
    db.update(songs).set({ deletedAt: new Date().toISOString() }).where(inArray(songs.id, removed)),
    audit(db, { actor, action: 'merge', entity: 'song', entityId: keep, before, after: { keep } }),
  ]);
  return true;
}

export async function listScores(db: Db, game: Game) {
  return db
    .select({
      id: scores.id,
      nickname: scores.nickname,
      value: scores.value,
      hidden: scores.hidden,
      createdAt: scores.createdAt,
    })
    .from(scores)
    .where(eq(scores.game, game))
    .orderBy(game === 'quiz' ? desc(scores.value) : asc(scores.value), asc(scores.createdAt))
    .limit(LEADERBOARD_SIZE);
}

export async function setScoreHidden(db: Db, actor: string, id: string, hidden: boolean) {
  await db.batch([
    db.update(scores).set({ hidden }).where(eq(scores.id, id)),
    audit(db, { actor, action: hidden ? 'hide' : 'show', entity: 'score', entityId: id }),
  ]);
}

export async function getRules(db: Db) {
  const [terms, [setting]] = await db.batch([
    db
      .select({ id: bannedTerms.id, term: bannedTerms.term })
      .from(bannedTerms)
      .orderBy(asc(bannedTerms.term)),
    db.select({ value: settings.value }).from(settings).where(eq(settings.key, 'moderation')),
  ]);
  const modes: ModerationModes = moderationModesSchema.safeParse(setting?.value).data ?? {
    wishes: 'pre',
    songs: 'pre',
  };
  return { terms, modes };
}

export async function setModes(db: Db, actor: string, modes: ModerationModes) {
  const { modes: before } = await getRules(db);
  const value = { value: modes, updatedBy: actor };
  await db.batch([
    db
      .insert(settings)
      .values({ key: 'moderation', ...value })
      .onConflictDoUpdate({ target: settings.key, set: value }),
    audit(db, {
      actor,
      action: 'update',
      entity: 'setting',
      entityId: 'moderation',
      before,
      after: modes,
    }),
  ]);
}

const CHUNK = 90;
const chunks = (ids: string[]) =>
  Array.from({ length: Math.ceil(ids.length / CHUNK) }, (_, i) =>
    ids.slice(i * CHUNK, (i + 1) * CHUNK),
  );

/** Flags what was already sent in and hides matching nicknames, so a new word works at once. */
export async function addBannedTerm(db: Db, actor: string, term: string) {
  const [wishRows, songRows, scoreRows] = await db.batch([
    db
      .select({ id: wishes.id, name: wishes.name, message: wishes.message })
      .from(wishes)
      .where(and(eq(wishes.flagged, false), isNull(wishes.deletedAt))),
    db
      .select({
        id: songs.id,
        title: songs.title,
        artist: songs.artist,
        suggestedBy: songs.suggestedBy,
      })
      .from(songs)
      .where(and(eq(songs.flagged, false), isNull(songs.deletedAt))),
    db
      .select({ id: scores.id, nickname: scores.nickname })
      .from(scores)
      .where(eq(scores.hidden, false)),
  ]);
  const matching = (rows: { id: string }[]) =>
    chunks(
      rows
        .filter(({ id: _, ...text }) =>
          hasBannedTerm(Object.values(text).filter(Boolean).join('\n'), [term]),
        )
        .map(({ id }) => id),
    );
  await db.batch([
    db.insert(bannedTerms).values({ term }).onConflictDoNothing(),
    audit(db, { actor, action: 'create', entity: 'banned_term', after: { term } }),
    ...matching(wishRows).map((ids) =>
      db.update(wishes).set({ flagged: true }).where(inArray(wishes.id, ids)),
    ),
    ...matching(songRows).map((ids) =>
      db.update(songs).set({ flagged: true }).where(inArray(songs.id, ids)),
    ),
    ...matching(scoreRows).map((ids) =>
      db.update(scores).set({ hidden: true }).where(inArray(scores.id, ids)),
    ),
  ]);
}

export async function removeBannedTerm(db: Db, actor: string, id: string) {
  const [before] = await db
    .select({ term: bannedTerms.term })
    .from(bannedTerms)
    .where(eq(bannedTerms.id, id));
  if (!before) return;
  await db.batch([
    db.delete(bannedTerms).where(eq(bannedTerms.id, id)),
    audit(db, { actor, action: 'delete', entity: 'banned_term', entityId: id, before }),
  ]);
}
