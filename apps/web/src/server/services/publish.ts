import { changeAreas, type PublishState, publishState } from '@oo27/core/publish';
import { type Db, schema } from '@oo27/db';
import { and, desc, gt, inArray, ne } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';

const { auditLog, publishLog } = schema;

const MOST_ROWS = 1000;
const HISTORY = 20;

const latest = (db: Db, limit: number) =>
  db.select().from(publishLog).orderBy(desc(publishLog.triggeredAt)).limit(limit);

export const lastPublishAt = async (db: Db) => (await latest(db, 1))[0]?.triggeredAt ?? null;

type AuditRow = typeof auditLog.$inferSelect;

const {
  asoPackages,
  colours,
  faqs,
  likelyQuestions,
  loveNotes,
  memories,
  moments,
  predictions,
  puzzleImages,
  quizQuestions,
  squadMembers,
  storyMilestones,
  travelItems,
  travelTabs,
} = schema;

type ListArea = Exclude<keyof typeof changeAreas, 'setting'>;

/** Where each kind of item lives, and the column people know it by. */
const lists = {
  story_milestone: [storyMilestones, storyMilestones.title],
  memory: [memories, memories.title],
  moment: [moments, moments.caption],
  squad_member: [squadMembers, squadMembers.name],
  faq: [faqs, faqs.question],
  travel_tab: [travelTabs, travelTabs.label],
  travel_item: [travelItems, travelItems.title],
  colour: [colours, colours.name],
  love_note: [loveNotes, loveNotes.text],
  quiz_question: [quizQuestions, quizQuestions.question],
  likely_question: [likelyQuestions, likelyQuestions.question],
  prediction: [predictions, predictions.question],
  puzzle_image: [puzzleImages, puzzleImages.slot],
  aso_package: [asoPackages, asoPackages.name],
} as const satisfies Record<ListArea, readonly [{ id: SQLiteColumn }, SQLiteColumn]>;

/** Deleted items keep their row, so they still have a name. */
async function namesOf(db: Db, areas: Set<string>) {
  const found = await Promise.all(
    Object.entries(lists)
      .filter(([area]) => areas.has(area))
      .map(([, [table, name]]) => db.select({ id: table.id, name }).from(table)),
  );
  return new Map(found.flat().map(({ id, name }) => [id, String(name)]));
}

export type Change = {
  id: string;
  area: string;
  name: string | null;
  action: string;
  actor: string;
  at: string;
};

const thingOf = ({ action, entity, entityId }: AuditRow) =>
  `${entity} ${action === 'reorder' ? 'order' : entityId}`;

/** One line for each thing that changed, however many times it was edited. Newest first. */
function summarise(rows: AuditRow[], names: Map<string, string>): Change[] {
  const things = new Map<string, AuditRow[]>();
  for (const row of rows) things.set(thingOf(row), [...(things.get(thingOf(row)) ?? []), row]);

  return [...things.values()].flatMap((history) => {
    const [newest] = history;
    if (!newest) return [];
    const { id, entity, entityId, action, actorEmail: actor, createdAt: at } = newest;
    const change = { id, area: entity, action, actor, at };
    if (action === 'reorder') return { ...change, name: null };
    if (entity === 'setting') return { ...change, name: entityId };
    const name = names.get(entityId ?? '');
    const isNew = history.some((row) => row.action === 'create');
    if (!name || (isNew && action === 'delete')) return [];
    return { ...change, name, action: isNew && action !== 'hide' ? 'create' : action };
  });
}

/** Settings that no public page is built from. */
const privateSettings = ['moderation', 'asoEbiMessage', 'goingCountOffset', 'liveStreamUrl'];

async function changesSince(db: Db, since: string | null) {
  const rows = await db
    .select()
    .from(auditLog)
    .where(
      and(
        inArray(auditLog.entity, Object.keys(changeAreas)),
        ne(auditLog.action, 'reset_votes'),
        since ? gt(auditLog.createdAt, since) : undefined,
      ),
    )
    .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
    .limit(MOST_ROWS);
  const visible = rows.filter(
    ({ entity, entityId }) => entity !== 'setting' || !privateSettings.includes(entityId ?? ''),
  );
  return summarise(visible, await namesOf(db, new Set(visible.map(({ entity }) => entity))));
}

export async function getPublishStatus(db: Db, liveAt: string | null, now = Date.now()) {
  const history = (await latest(db, HISTORY)).map(({ id, actorEmail, triggeredAt }) => ({
    id,
    actor: actorEmail,
    at: triggeredAt,
    state: publishState(triggeredAt, liveAt, now),
  }));
  const [last] = history;
  const state: PublishState | null = last?.state ?? null;
  // A publish on its way already carries the earlier changes.
  const changes = await changesSince(db, last && state === 'building' ? last.at : liveAt);
  return { changes, history, state, liveAt };
}

export type PublishResult = { ok: true } | { ok: false; reason: 'busy' | 'refused' };

/** `start` asks Cloudflare for a new build, and gives back the build's id. */
export async function publish(
  db: Db,
  actor: string,
  liveAt: string | null,
  start: () => Promise<string | null>,
): Promise<PublishResult> {
  const [last] = await latest(db, 1);
  if (last && publishState(last.triggeredAt, liveAt) === 'building') {
    return { ok: false, reason: 'busy' };
  }
  const triggeredAt = new Date().toISOString();
  let buildId: string | null;
  try {
    buildId = await start();
  } catch (error) {
    console.error('Publish refused', error);
    return { ok: false, reason: 'refused' };
  }
  await db
    .insert(publishLog)
    .values({ actorEmail: actor, triggeredAt, buildId, status: 'started' });
  return { ok: true };
}
