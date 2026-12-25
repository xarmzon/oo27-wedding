import { type ContentBlock, isSectionShown } from '@oo27/core/content';
import { perGameSchema } from '@oo27/core/games';
import { photoSchema } from '@oo27/core/photos';
import { toForms } from '@oo27/core/settings';
import { type Db, schema } from '@oo27/db';
import { and, asc, eq, getTableColumns, isNull } from 'drizzle-orm';
import { z } from 'zod';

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
  settings,
  squadMembers,
  storyMilestones,
  travelItems,
  travelTabs,
} = schema;

const adminOnly = ['createdAt', 'updatedAt', 'deletedAt', 'sort', 'visible', 'active'] as const;
type AdminOnly = (typeof adminOnly)[number];

function columns<Table extends Parameters<typeof getTableColumns>[0]>(table: Table) {
  const all = Object.entries(getTableColumns(table));
  return Object.fromEntries(
    all.filter(([name]) => !adminOnly.some((hidden) => hidden === name)),
  ) as Omit<Table['_']['columns'], AdminOnly>;
}

const person = z.object({ full: z.string(), short: z.string() });
const text = z.string().catch('');
const time = z.string().nullable().catch(null);

/** Only what guests may know. Anything new stays out until it is added here. */
function publicSettings(values: Record<string, unknown>) {
  const { wedding, gifts, signups, sharing, secret } = toForms(values);
  const { visible, ...bank } = gifts;
  return {
    bride: person.parse(values.bride),
    groom: person.parse(values.groom),
    hashtag: text.parse(values.hashtag),
    weddingAt: z.string().parse(values.weddingDateTime),
    city: wedding.city,
    venue: wedding.venueVisible ? wedding.venue : null,
    liveStreamOpensAt: time.parse(values.liveStreamOpensAt),
    guestUploadsOpenAt: time.parse(values.guestUploadsOpenAt),
    asoEbiDeadline: time.parse(values.asoEbiDeadline),
    bank: visible ? bank : null,
    fromOptions: signups.fromOptions,
    maxParty: Number(signups.maxParty) || 1,
    perGame: perGameSchema.safeParse(values.quiz).data?.perGame ?? 5,
    storyQuote: text.parse(values.storyQuote),
    coupleReply: text.parse(values.coupleReply),
    hero: photoSchema.safeParse(values.heroPhoto).data ?? null,
    sharing,
    secretMessage: secret.message,
  };
}

/**
 * Everything the public pages are built from. It holds memories that are still locked and the
 * secret message, so a page must send guests only the parts they may see.
 */
export async function buildSnapshot(db: Db) {
  const takenAt = new Date().toISOString();
  const [values, story, vault, moment, squad, faq, tabs, travel, colour, notes, ...games] =
    await db.batch([
      db.select({ key: settings.key, value: settings.value }).from(settings),
      db
        .select(columns(storyMilestones))
        .from(storyMilestones)
        .where(and(isNull(storyMilestones.deletedAt), eq(storyMilestones.visible, true)))
        .orderBy(asc(storyMilestones.sort), asc(storyMilestones.id)),
      db
        .select(columns(memories))
        .from(memories)
        .where(eq(memories.visible, true))
        .orderBy(asc(memories.n)),
      db
        .select(columns(moments))
        .from(moments)
        .where(and(isNull(moments.deletedAt), eq(moments.visible, true)))
        .orderBy(asc(moments.sort), asc(moments.id)),
      db
        .select(columns(squadMembers))
        .from(squadMembers)
        .where(and(isNull(squadMembers.deletedAt), eq(squadMembers.visible, true)))
        .orderBy(asc(squadMembers.sort), asc(squadMembers.id)),
      db
        .select(columns(faqs))
        .from(faqs)
        .where(and(isNull(faqs.deletedAt), eq(faqs.visible, true)))
        .orderBy(asc(faqs.sort), asc(faqs.id)),
      db.select(columns(travelTabs)).from(travelTabs).orderBy(asc(travelTabs.sort)),
      db
        .select(columns(travelItems))
        .from(travelItems)
        .where(and(isNull(travelItems.deletedAt), eq(travelItems.visible, true)))
        .orderBy(asc(travelItems.sort), asc(travelItems.id)),
      db
        .select(columns(colours))
        .from(colours)
        .where(and(isNull(colours.deletedAt), eq(colours.visible, true)))
        .orderBy(asc(colours.sort), asc(colours.id)),
      db
        .select(columns(loveNotes))
        .from(loveNotes)
        .where(and(isNull(loveNotes.deletedAt), eq(loveNotes.visible, true)))
        .orderBy(asc(loveNotes.sort), asc(loveNotes.id)),
      db
        .select(columns(quizQuestions))
        .from(quizQuestions)
        .where(and(isNull(quizQuestions.deletedAt), eq(quizQuestions.visible, true)))
        .orderBy(asc(quizQuestions.sort), asc(quizQuestions.id)),
      db
        .select(columns(likelyQuestions))
        .from(likelyQuestions)
        .where(and(isNull(likelyQuestions.deletedAt), eq(likelyQuestions.visible, true)))
        .orderBy(asc(likelyQuestions.sort), asc(likelyQuestions.id)),
      db
        .select(columns(predictions))
        .from(predictions)
        .where(isNull(predictions.deletedAt))
        .orderBy(asc(predictions.sort), asc(predictions.id)),
      db.select(columns(puzzleImages)).from(puzzleImages).orderBy(asc(puzzleImages.slot)),
      db
        .select(columns(asoPackages))
        .from(asoPackages)
        .where(and(isNull(asoPackages.deletedAt), eq(asoPackages.active, true)))
        .orderBy(asc(asoPackages.sort), asc(asoPackages.id)),
    ]);
  const [quiz, likely, predicted, puzzle, packages] = games;
  const known = Object.fromEntries(values.map(({ key, value }) => [key, value]));
  const ifShown = <Row>(block: ContentBlock, rows: Row[]) =>
    isSectionShown(known, block) ? rows : [];
  return {
    takenAt: takenAt as string | null,
    settings: publicSettings(known),
    story: ifShown('story', story),
    memories: ifShown('memories', vault),
    moments: ifShown('moments', moment),
    squad: ifShown('squad', squad),
    faq: ifShown('faq', faq),
    travelTabs: ifShown('travel', tabs),
    travel: ifShown('travel', travel),
    colours: ifShown('colours', colour),
    notes: ifShown('notes', notes),
    quiz,
    likely,
    predictions: predicted.map(({ answerIndex, ...row }) => ({
      ...row,
      answerIndex: row.revealed ? answerIndex : null,
    })),
    puzzle,
    asoPackages: packages.map(({ stockLimit: _, ...row }) => row),
  };
}

export type Snapshot = Awaited<ReturnType<typeof buildSnapshot>>;
