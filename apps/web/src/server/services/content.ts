import {
  type ContentBlock,
  contentBlocks,
  isSectionShown,
  type ListKind,
  type MemoryForm,
  type SaveItem,
  type SavePhoto,
  sectionSetting,
  type TabForm,
  unlockTime,
  type VisibleKind,
} from '@oo27/core/content';
import { PER_GAME, perGameSchema } from '@oo27/core/games';
import { fromPhoto, photoSchema } from '@oo27/core/photos';
import { type Db, schema, ulid } from '@oo27/db';
import { and, asc, eq, inArray, isNull, max } from 'drizzle-orm';
import { audit } from './audit.ts';
import { saveValues } from './settings.ts';

const {
  colours,
  faqs,
  likelyQuestions,
  loveNotes,
  memories,
  moments,
  predictions,
  predictionVotes,
  puzzleImages,
  quizQuestions,
  settings,
  squadMembers,
  storyMilestones,
  travelItems,
  travelTabs,
} = schema;

const tables = {
  story: storyMilestones,
  moments,
  squad: squadMembers,
  faq: faqs,
  travel: travelItems,
  colours,
  notes: loveNotes,
  quiz: quizQuestions,
  likely: likelyQuestions,
  predictions,
};

const entities: Record<ListKind, string> = {
  story: 'story_milestone',
  moments: 'moment',
  squad: 'squad_member',
  faq: 'faq',
  travel: 'travel_item',
  colours: 'colour',
  notes: 'love_note',
  quiz: 'quiz_question',
  likely: 'likely_question',
  predictions: 'prediction',
};

/** Every list has id, sort and deletedAt. The zod schema for each kind checks its own fields. */
const tableOf = (kind: ListKind) => tables[kind] as unknown as typeof faqs;
type Values = Partial<typeof faqs.$inferInsert>;
type NewValues = typeof faqs.$inferInsert;

const live = (kind: ListKind, id: string) => {
  const table = tableOf(kind);
  return and(eq(table.id, id), isNull(table.deletedAt));
};

const HERO = 'heroPhoto';

/** Turns a form into columns. */
function toRow(form: SaveItem['form']) {
  if ('photo' in form) {
    const { photo, ...rest } = form;
    return { ...rest, ...fromPhoto(photo) };
  }
  return 'cityKey' in form ? { ...form, cityKey: form.cityKey || null } : form;
}

/** All of it at once: it is just over a hundred short rows, and the overview needs most of them. */
export async function listContent(db: Db) {
  const [
    story,
    vault,
    moment,
    squad,
    faq,
    tabs,
    travel,
    colour,
    notes,
    puzzle,
    quiz,
    likely,
    predicted,
    texts,
  ] = await db.batch([
    db
      .select()
      .from(storyMilestones)
      .where(isNull(storyMilestones.deletedAt))
      .orderBy(asc(storyMilestones.sort), asc(storyMilestones.id)),
    db.select().from(memories).orderBy(asc(memories.n)),
    db
      .select()
      .from(moments)
      .where(isNull(moments.deletedAt))
      .orderBy(asc(moments.sort), asc(moments.id)),
    db
      .select()
      .from(squadMembers)
      .where(isNull(squadMembers.deletedAt))
      .orderBy(asc(squadMembers.sort), asc(squadMembers.id)),
    db.select().from(faqs).where(isNull(faqs.deletedAt)).orderBy(asc(faqs.sort), asc(faqs.id)),
    db.select().from(travelTabs).orderBy(asc(travelTabs.sort)),
    db
      .select()
      .from(travelItems)
      .where(isNull(travelItems.deletedAt))
      .orderBy(asc(travelItems.sort), asc(travelItems.id)),
    db
      .select()
      .from(colours)
      .where(isNull(colours.deletedAt))
      .orderBy(asc(colours.sort), asc(colours.id)),
    db
      .select()
      .from(loveNotes)
      .where(isNull(loveNotes.deletedAt))
      .orderBy(asc(loveNotes.sort), asc(loveNotes.id)),
    db.select().from(puzzleImages).orderBy(asc(puzzleImages.slot)),
    db
      .select()
      .from(quizQuestions)
      .where(isNull(quizQuestions.deletedAt))
      .orderBy(asc(quizQuestions.sort), asc(quizQuestions.id)),
    db
      .select()
      .from(likelyQuestions)
      .where(isNull(likelyQuestions.deletedAt))
      .orderBy(asc(likelyQuestions.sort), asc(likelyQuestions.id)),
    db
      .select()
      .from(predictions)
      .where(isNull(predictions.deletedAt))
      .orderBy(asc(predictions.sort), asc(predictions.id)),
    db
      .select({ key: settings.key, value: settings.value })
      .from(settings)
      .where(
        inArray(settings.key, [
          'storyQuote',
          ...contentBlocks.map(sectionSetting),
          'signup',
          'quiz',
          'weddingDateTime',
          HERO,
        ]),
      ),
  ]);
  const known = Object.fromEntries(texts.map(({ key, value }) => [key, value]));
  const setting = (key: string) => known[key];
  const quote = setting('storyQuote');
  const wedding = setting('weddingDateTime');
  const signup = setting('signup') as { fromOptions?: string[] } | undefined;
  return {
    story,
    memories: vault,
    moments: moment,
    squad,
    faq,
    travel,
    travelTabs: tabs,
    colours: colour,
    notes,
    puzzle,
    quiz,
    likely,
    predictions: predicted,
    perGame: toPerGame(setting('quiz')),
    weddingAt: typeof wedding === 'string' ? wedding : null,
    hero: photoSchema.safeParse(setting(HERO)).data,
    quote: typeof quote === 'string' ? quote : '',
    hiddenSections: contentBlocks.filter((block) => !isSectionShown(known, block)),
    cities: signup?.fromOptions ?? [],
  };
}

const toPerGame = (value: unknown) =>
  perGameSchema.safeParse(value).data?.perGame ?? PER_GAME.default;

/** Votes and the answer point to an option by its place, so an option can't go once either exists. */
async function keepsOptions(db: Db, id: string, options: string[]) {
  const [[before], votes] = await Promise.all([
    db.select().from(predictions).where(eq(predictions.id, id)),
    db.$count(predictionVotes, eq(predictionVotes.predictionId, id)),
  ]);
  if (!before || options.length >= before.options.length) return true;
  return votes === 0 && before.answerIndex === null;
}

/** The quiz needs as many showing questions as one game asks. */
async function quizCanLose(db: Db, id: string) {
  const [showing, [rules]] = await db.batch([
    db
      .select({ id: quizQuestions.id })
      .from(quizQuestions)
      .where(and(eq(quizQuestions.visible, true), isNull(quizQuestions.deletedAt))),
    db.select({ value: settings.value }).from(settings).where(eq(settings.key, 'quiz')),
  ]);
  return !showing.some((row) => row.id === id) || showing.length > toPerGame(rules?.value);
}

export async function saveItem(db: Db, actor: string, item: SaveItem) {
  const { kind, id, form } = item;
  const table = tableOf(kind);
  const entity = entities[kind];
  const after = toRow(form);
  if (id) {
    const [before] = await db.select().from(table).where(live(kind, id));
    if (!before) return false;
    if (item.kind === 'predictions' && !(await keepsOptions(db, id, item.form.options)))
      return false;
    await db.batch([
      db
        .update(table)
        .set(after as Values)
        .where(live(kind, id)),
      audit(db, { actor, action: 'update', entity, entityId: id, before, after }),
    ]);
    return true;
  }
  const [last] = await db.select({ sort: max(table.sort) }).from(table);
  const created = ulid();
  await db.batch([
    db
      .insert(table)
      .values({ ...after, id: created, sort: (last?.sort ?? -1) + 1 } as unknown as NewValues),
    audit(db, { actor, action: 'create', entity, entityId: created, after }),
  ]);
  return true;
}

/** The ids are one whole list, or one travel tab. They swap places only with each other. */
export async function reorderItems(db: Db, actor: string, kind: ListKind, ids: string[]) {
  const table = tableOf(kind);
  const before = await db
    .select({ id: table.id, sort: table.sort })
    .from(table)
    .where(and(inArray(table.id, ids), isNull(table.deletedAt)))
    .orderBy(asc(table.sort), asc(table.id));
  const known = new Set(before.map(({ id }) => id));
  const after = [...new Set(ids)].filter((id) => known.has(id));
  const first = after.find((id, i) => before[i]?.id !== id);
  if (!first) return;
  await db.batch([
    audit(db, {
      actor,
      action: 'reorder',
      entity: entities[kind],
      entityId: first,
      before: before.map(({ id }) => id),
      after,
    }),
    ...after.map((id, sort) => db.update(table).set({ sort }).where(eq(table.id, id))),
  ]);
}

export async function setVisible(
  db: Db,
  actor: string,
  { kind, id, visible }: { kind: VisibleKind; id: string; visible: boolean },
) {
  if (kind === 'quiz' && !visible && !(await quizCanLose(db, id))) return false;
  const [change, entity] =
    kind === 'memories'
      ? [db.update(memories).set({ visible }).where(eq(memories.id, id)), 'memory']
      : [db.update(tableOf(kind)).set({ visible }).where(live(kind, id)), entities[kind]];
  await db.batch([
    change,
    audit(db, { actor, action: visible ? 'show' : 'hide', entity, entityId: id }),
  ]);
  return true;
}

export async function removeItem(db: Db, actor: string, kind: ListKind, id: string) {
  const table = tableOf(kind);
  const [before] = await db.select().from(table).where(live(kind, id));
  if (!before) return true;
  if (kind === 'quiz' && !(await quizCanLose(db, id))) return false;
  await db.batch([
    db.update(table).set({ deletedAt: new Date().toISOString() }).where(live(kind, id)),
    audit(db, { actor, action: 'delete', entity: entities[kind], entityId: id, before }),
  ]);
  return true;
}

export async function restoreItem(db: Db, actor: string, kind: ListKind, id: string) {
  const table = tableOf(kind);
  await db.batch([
    db.update(table).set({ deletedAt: null }).where(eq(table.id, id)),
    audit(db, { actor, action: 'restore', entity: entities[kind], entityId: id }),
  ]);
}

export async function saveMemory(db: Db, actor: string, id: string, form: MemoryForm) {
  const [before] = await db.select().from(memories).where(eq(memories.id, id));
  if (!before) return false;
  const after = {
    title: form.title,
    text: form.text,
    unlockAt: unlockTime(form),
    ...fromPhoto(form.photo),
  };
  await db.batch([
    db.update(memories).set(after).where(eq(memories.id, id)),
    audit(db, { actor, action: 'update', entity: 'memory', entityId: id, before, after }),
  ]);
  return true;
}

export async function saveTab(db: Db, actor: string, id: string, form: TabForm) {
  const [before] = await db.select().from(travelTabs).where(eq(travelTabs.id, id));
  if (!before) return false;
  await db.batch([
    db.update(travelTabs).set(form).where(eq(travelTabs.id, id)),
    audit(db, { actor, action: 'update', entity: 'travel_tab', entityId: id, before, after: form }),
  ]);
  return true;
}

export const saveQuote = (db: Db, actor: string, quote: string) =>
  saveValues(db, actor, { storyQuote: quote });

export const showSection = (db: Db, actor: string, block: ContentBlock, visible: boolean) =>
  saveValues(db, actor, { [sectionSetting(block)]: visible });

export async function savePerGame(db: Db, actor: string, perGame: number) {
  const showing = await db.$count(
    quizQuestions,
    and(eq(quizQuestions.visible, true), isNull(quizQuestions.deletedAt)),
  );
  if (showing < perGame) return false;
  await saveValues(db, actor, { quiz: { perGame } });
  return true;
}

const photoTables = {
  story: storyMilestones,
  memories,
  moments,
  squad: squadMembers,
  puzzle: puzzleImages,
};
const photoEntities = {
  story: entities.story,
  memories: 'memory',
  moments: entities.moments,
  squad: entities.squad,
  puzzle: 'puzzle_image',
};

export async function savePhoto(db: Db, actor: string, { target, id, form }: SavePhoto) {
  if (target === 'hero') {
    await saveValues(db, actor, { [HERO]: form.photo });
    return true;
  }
  if (!id) return false;
  const table = photoTables[target] as unknown as typeof puzzleImages;
  const [before] = await db
    .select({ imageKey: table.imageKey, imageAlt: table.imageAlt })
    .from(table)
    .where(eq(table.id, id));
  if (!before) return false;
  const after = fromPhoto(form.photo);
  await db.batch([
    db.update(table).set(after).where(eq(table.id, id)),
    audit(db, {
      actor,
      action: 'update',
      entity: photoEntities[target],
      entityId: id,
      before,
      after,
    }),
  ]);
  return true;
}
