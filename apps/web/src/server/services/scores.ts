import type { Game } from '@oo27/core/enums';
import { perGameSchema } from '@oo27/core/games';
import { hasBannedTerm } from '@oo27/core/moderation';
import {
  isPossibleScore,
  type PublicData,
  type PublicOutput,
  TOP_SCORES,
} from '@oo27/core/public-api';
import { type Db, schema } from '@oo27/db';
import { and, asc, desc, eq, gt, sql } from 'drizzle-orm';
import { Refused } from '../public-write.ts';

const { bannedTerms, scores, settings } = schema;

const MINUTE = 60_000;

/** Someone who plays often is on the board once, with their best. A family can share a phone. */
function topScores(db: Db, game: Game) {
  const byBest = game === 'quiz' ? desc : asc;
  const player = sql`${scores.voterHash}, lower(${scores.nickname})`;
  const ranked = db
    .select({
      id: scores.id,
      nickname: scores.nickname,
      value: scores.value,
      voterHash: scores.voterHash,
      createdAt: scores.createdAt,
      turn: sql<number>`row_number() over (partition by ${player} order by ${byBest(scores.value)}, ${scores.createdAt}, ${scores.id})`.as(
        'turn',
      ),
    })
    .from(scores)
    .where(and(eq(scores.game, game), eq(scores.hidden, false)))
    .as('ranked');
  return db
    .select({
      id: ranked.id,
      nickname: ranked.nickname,
      value: ranked.value,
      voterHash: ranked.voterHash,
    })
    .from(ranked)
    .where(eq(ranked.turn, 1))
    .orderBy(byBest(ranked.value), asc(ranked.createdAt), asc(ranked.id))
    .limit(TOP_SCORES);
}

export const getScores = async (db: Db, game: Game): Promise<PublicOutput<'scores'>> => ({
  scores: await topScores(db, game),
});

export async function sendScore(
  db: Db,
  { game, nickname, value, device }: PublicData<'sendScore'>,
  _ipHash: string,
  hash: (text: string) => Promise<string>,
  now = new Date(),
): Promise<PublicOutput<'sendScore'>> {
  const voterHash = await hash(device);
  const [[quiz], [latest], terms] = await db.batch([
    db.select({ value: settings.value }).from(settings).where(eq(settings.key, 'quiz')),
    db
      .select({ id: scores.id })
      .from(scores)
      .where(
        and(
          eq(scores.voterHash, voterHash),
          eq(scores.game, game),
          sql`lower(${scores.nickname}) = lower(${nickname})`,
          gt(scores.createdAt, new Date(now.getTime() - MINUTE).toISOString()),
        ),
      )
      .limit(1),
    db.select({ term: bannedTerms.term }).from(bannedTerms),
  ]);
  const perGame = perGameSchema.safeParse(quiz?.value).data?.perGame;
  if (!isPossibleScore(game, value, perGame)) {
    throw new Refused('invalid', { value: 'That score isn’t possible' });
  }
  if (latest) throw new Refused('tooMany');

  const hidden = hasBannedTerm(
    nickname,
    terms.map(({ term }) => term),
  );
  const [saved] = await db
    .insert(scores)
    .values({
      game,
      nickname,
      value,
      better: game === 'quiz' ? 'high' : 'low',
      voterHash,
      hidden,
      createdAt: now.toISOString(),
    })
    .returning({ id: scores.id });
  if (!saved) throw new Error('The score was not saved');
  if (hidden) return { id: saved.id, place: null };

  const name = nickname.toLowerCase();
  const top = await topScores(db, game);
  const at = top.findIndex(
    (row) => row.voterHash === voterHash && row.nickname.toLowerCase() === name,
  );
  return { id: top[at]?.id ?? saved.id, place: at < 0 ? null : at + 1 };
}
