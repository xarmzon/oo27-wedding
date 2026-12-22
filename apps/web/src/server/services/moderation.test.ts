import { reviewSearchSchema } from '@oo27/core/moderation';
import { type Db, schema } from '@oo27/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  addBannedTerm,
  countReviews,
  getRules,
  listScores,
  listSongs,
  listWishes,
  mergeSongs,
  removeBannedTerm,
  setModes,
  setReviewStatus,
  setScoreHidden,
  updateSong,
} from './moderation.ts';
import { createTestDb } from './test-db.ts';

const { auditLog, bannedTerms, scores, settings, songs, songVotes, wishes } = schema;
const actor = 'kayode@example.com';
const search = (values: object = {}) => reviewSearchSchema.parse(values);

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([
    db.delete(songVotes),
    db.delete(songs),
    db.delete(wishes),
    db.delete(scores),
    db.delete(bannedTerms),
    db.delete(settings),
    db.delete(auditLog),
  ]);
});

const actions = async () => (await db.select().from(auditLog)).map(({ action }) => action);

async function wish(name: string, values: Partial<typeof wishes.$inferInsert> = {}) {
  const [row] = await db
    .insert(wishes)
    .values({ name, message: 'God bless', ...values })
    .returning({ id: wishes.id });
  return row?.id ?? '';
}

async function song(
  title: string,
  voters: string[] = [],
  status: 'pending' | 'approved' = 'pending',
) {
  const [row] = await db
    .insert(songs)
    .values({ title, artist: 'Davido', votes: voters.length, status })
    .returning({ id: songs.id });
  const id = row?.id ?? '';
  if (voters.length > 0) {
    await db.insert(songVotes).values(voters.map((voterHash) => ({ songId: id, voterHash })));
  }
  return id;
}

describe('wishes', () => {
  it('shows flagged ones first, then the newest', async () => {
    await wish('Old', { createdAt: '2027-01-01T10:00:00.000Z' });
    await wish('New', { createdAt: '2027-01-03T10:00:00.000Z' });
    await wish('Spam', { createdAt: '2026-01-01T10:00:00.000Z', flagged: true });
    await wish('Seen', { status: 'approved' });
    await wish('Gone', { deletedAt: '2027-01-03T10:00:00.000Z' });
    const names = (await listWishes(db, search())).map(({ name }) => name);
    expect(names).toEqual(['Spam', 'New', 'Old']);
    expect((await countReviews(db)).wishes).toEqual({ pending: 3, approved: 1, hidden: 0 });
  });

  it('approves several at once and only records real changes', async () => {
    const first = await wish('Ada');
    const second = await wish('Bola', { status: 'approved' });
    await setReviewStatus(db, actor, { kind: 'wishes', ids: [first, second], status: 'approved' });
    expect(await listWishes(db, search({ status: 'approved' }))).toHaveLength(2);
    expect(await actions()).toEqual(['status']);
  });
});

describe('songs', () => {
  it('fixes the spelling', async () => {
    const id = await song('Asurance');
    expect(await updateSong(db, actor, id, { title: 'Assurance', artist: 'Davido' })).toBe(true);
    expect(await updateSong(db, actor, 'nope', { title: 'A', artist: 'B' })).toBe(false);
    expect((await listSongs(db, search()))[0]?.title).toBe('Assurance');
  });

  it('merges votes and counts each person once', async () => {
    const keep = await song('Assurance', ['a', 'b', 'c']);
    const other = await song('Assurance (Live)', ['c', 'd'], 'approved');
    const third = await song('Asurance', ['d', 'e']);
    expect(await mergeSongs(db, actor, keep, [keep, other, third])).toBe(true);
    expect(await listSongs(db, search({ status: 'approved' }))).toMatchObject([
      { id: keep, votes: 5 },
    ]);
    expect(await listSongs(db, search())).toEqual([]);
    expect(await db.select().from(songVotes).where(eq(songVotes.songId, other))).toEqual([]);
  });

  it('won’t merge when the song to keep isn’t one of them', async () => {
    const ids = [await song('A'), await song('B')];
    expect(await mergeSongs(db, actor, 'nope', ids)).toBe(false);
    expect(await listSongs(db, search())).toHaveLength(2);
  });
});

describe('leaderboard', () => {
  const score = (nickname: string, value: number, game: 'quiz' | 'puzzle' = 'quiz') => ({
    nickname,
    value,
    game,
    better: game === 'quiz' ? ('high' as const) : ('low' as const),
    voterHash: nickname,
  });

  it('puts the best first for each game', async () => {
    await db
      .insert(scores)
      .values([
        score('Ada', 3),
        score('Bola', 5),
        score('Ada', 20, 'puzzle'),
        score('Bola', 9, 'puzzle'),
      ]);
    const names = async (game: 'quiz' | 'puzzle') =>
      (await listScores(db, game)).map(({ nickname }) => nickname);
    expect(await names('quiz')).toEqual(['Bola', 'Ada']);
    expect(await names('puzzle')).toEqual(['Bola', 'Ada']);
  });

  it('hides and shows a score', async () => {
    await db.insert(scores).values(score('Ada', 3));
    const [ada] = await listScores(db, 'quiz');
    await setScoreHidden(db, actor, ada?.id ?? '', true);
    expect((await listScores(db, 'quiz'))[0]?.hidden).toBe(true);
    await setScoreHidden(db, actor, ada?.id ?? '', false);
    expect(await actions()).toEqual(['hide', 'show']);
  });

  it('hides a banned nickname in every game', async () => {
    await db
      .insert(scores)
      .values([score('Rude', 5), score('rude', 9, 'puzzle'), score('Prudence', 4)]);
    await addBannedTerm(db, actor, 'rude');
    const all = await db.select().from(scores);
    expect(all.filter(({ hidden }) => hidden).map(({ nickname }) => nickname)).toEqual([
      'Rude',
      'rude',
    ]);
  });
});

describe('rules', () => {
  it('flags what was already sent in, and copes with a long list', async () => {
    await db.batch([
      db
        .insert(wishes)
        .values(
          Array.from({ length: 10 }, (_, i) => ({ name: `G${i}`, message: 'Free cash here' })),
        ),
      ...Array.from({ length: 9 }, () =>
        db
          .insert(wishes)
          .values(Array.from({ length: 10 }, (_, i) => ({ name: `H${i}`, message: 'free cash' }))),
      ),
    ]);
    await wish('Ada');
    await addBannedTerm(db, actor, 'free cash');
    const flagged = await db.select().from(wishes).where(eq(wishes.flagged, true));
    expect(flagged).toHaveLength(100);
  });

  it('adds a word once and removes it', async () => {
    await addBannedTerm(db, actor, 'spam');
    await addBannedTerm(db, actor, 'spam');
    const { terms } = await getRules(db);
    expect(terms.map(({ term }) => term)).toEqual(['spam']);
    await removeBannedTerm(db, actor, terms[0]?.id ?? '');
    expect((await getRules(db)).terms).toEqual([]);
  });

  it('waits for approval until told otherwise', async () => {
    expect((await getRules(db)).modes).toEqual({ wishes: 'pre', songs: 'pre' });
    await setModes(db, actor, { wishes: 'post', songs: 'pre' });
    await setModes(db, actor, { wishes: 'post', songs: 'post' });
    expect((await getRules(db)).modes).toEqual({ wishes: 'post', songs: 'post' });
  });
});
