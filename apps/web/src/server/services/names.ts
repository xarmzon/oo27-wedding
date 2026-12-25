import type { ActivityArea } from '@oo27/core/activity';
import { type Db, schema } from '@oo27/db';
import { inArray } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';

const { asoOrders, bannedTerms, scores, signups, songs, wishes } = schema;
const { asoPackages, colours, faqs, likelyQuestions, loveNotes, memories, moments } = schema;
const { predictions, puzzleImages, quizQuestions, squadMembers, storyMilestones } = schema;
const { calculations, expenses, notes, tasks, travelItems, travelTabs } = schema;

/** Where each kind of item lives, and the column people know it by. */
const lists = {
  signup: [signups, signups.name],
  aso_order: [asoOrders, asoOrders.name],
  expense: [expenses, expenses.name],
  calculation: [calculations, calculations.name],
  task: [tasks, tasks.title],
  note: [notes, notes.text],
  wish: [wishes, wishes.name],
  song: [songs, songs.title],
  score: [scores, scores.nickname],
  banned_term: [bannedTerms, bannedTerms.term],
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
} as const satisfies Record<
  Exclude<ActivityArea, 'setting' | 'budget' | 'all_data'>,
  readonly [{ id: SQLiteColumn }, SQLiteColumn]
>;

/** A note has no title, so its first line is its name. */
const firstLine = (text: string) => text.split('\n', 1)[0] ?? text;

/** D1 allows 100 values in one query. */
const MOST_IDS = 90;

/** Current names by ID. Deleted items keep their row, so they still have one. */
export async function namesOf(db: Db, areas: Set<string>, ids?: Set<string>) {
  const found = await Promise.all(
    Object.entries(lists)
      .filter(([area]) => areas.has(area))
      .map(([, [table, name]]) =>
        db
          .select({ id: table.id, name })
          .from(table)
          .where(ids && ids.size <= MOST_IDS ? inArray(table.id, [...ids]) : undefined),
      ),
  );
  return new Map(found.flat().map(({ id, name }) => [id, firstLine(String(name))]));
}
