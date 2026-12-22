import seed from '../../../../docs/seed/seed.json' with { type: 'json' };
import * as schema from '../schema/index.ts';
import type { Insert } from './sql.ts';

const travelKeys = ['road', 'air', 'stay', 'around'] as const;

const settings: Record<string, unknown> = {
  ...seed.settings,
  storyQuote: seed.storyQuote,
  coupleReply: seed.coupleReply,
  signup: { fromOptions: seed.signup.fromOptions, maxParty: seed.signup.maxParty },
  quiz: { perGame: seed.quizRules.perGame },
  // The couple chose to approve wishes and songs before they show.
  moderation: { wishes: 'pre', songs: 'pre' },
};

const withSort = <T>(rows: readonly T[]) => rows.map((row, sort) => ({ ...row, sort }));

/** The approved content from docs/seed/seed.json. Photos are added later, in the admin. */
export function contentRows(): Insert[] {
  return [
    {
      table: schema.settings,
      rows: Object.entries(settings)
        // SQL null would break the "not null" value column, and a missing key means the same.
        .filter(([, value]) => value !== null)
        .map(([key, value]) => ({ key, value })),
    },
    {
      table: schema.storyMilestones,
      rows: withSort(seed.storyMilestones).map(({ image: _, ...row }) => row),
    },
    {
      table: schema.memories,
      rows: seed.memories.map(({ image: _, unlockAt, ...row }) => ({
        ...row,
        unlockAt: new Date(unlockAt).toISOString(),
      })),
    },
    {
      table: schema.moments,
      rows: withSort(seed.moments).map(({ caption, sort }) => ({ caption, sort })),
    },
    { table: schema.squadMembers, rows: seed.squad.map(({ image: _, ...row }) => row) },
    { table: schema.faqs, rows: seed.faq },
    {
      table: schema.travelTabs,
      rows: seed.travel.map(({ tab, tip }, sort) => ({
        key: travelKeys[sort],
        label: tab,
        tip,
        sort,
      })),
    },
    {
      table: schema.travelItems,
      rows: seed.travel.flatMap(({ items }, tab) =>
        withSort(items).map(({ key, ...row }) => ({
          ...row,
          tabKey: travelKeys[tab],
          cityKey: key || null,
        })),
      ),
    },
    {
      table: schema.colours,
      rows: withSort(seed.colours).map(({ role, name, hex, sort }) => ({
        role,
        name,
        hexes: hex,
        sort,
      })),
    },
    {
      table: schema.loveNotes,
      rows: withSort(seed.loveNotes).map(({ text, sort }) => ({ text, sort })),
    },
    {
      table: schema.quizQuestions,
      rows: withSort(seed.quiz).map(({ correct, ...row }) => ({
        ...row,
        correctIndex: row.options.indexOf(correct),
      })),
    },
    {
      table: schema.likelyQuestions,
      rows: withSort(seed.likely).map(({ question, sort }) => ({ question, sort })),
    },
    {
      table: schema.predictions,
      rows: withSort(seed.predictions).map(({ question, options, sort }) => ({
        question,
        options,
        sort,
      })),
    },
    { table: schema.asoPackages, rows: seed.asoPackages },
    { table: schema.puzzleImages, rows: [1, 2, 3].map((slot) => ({ slot })) },
    { table: schema.storageUsage, rows: [{ share: 'couple' }, { share: 'guest' }] },
  ];
}
