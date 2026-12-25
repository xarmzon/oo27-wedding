import { z } from 'zod';
import { travelTabKeys } from './enums.ts';
import { photoPurposes, photoSchema } from './photos.ts';
import { fromLagos } from './time.ts';

const text = (what: string, max: number) =>
  z.string().trim().min(1, `Enter ${what}`).max(max, `Use ${max} characters or fewer`);

export const storyFormSchema = z.object({
  eyebrow: text('the time or place', 60),
  title: text('a title', 60),
  text: text('the story', 600),
  photo: photoSchema,
});

export const momentFormSchema = z.object({
  caption: text('a caption', 80),
  photo: photoSchema,
});

export const squadFormSchema = z.object({
  role: text('a role', 40),
  name: text('a name', 60),
  line: text('a line about them', 120),
  photo: photoSchema,
  visible: z.boolean(),
});

export const faqFormSchema = z.object({
  question: text('a question', 120),
  answer: text('an answer', 800),
  visible: z.boolean(),
});

export const travelFormSchema = z.object({
  tabKey: z.enum(travelTabKeys),
  cityKey: z.string().trim().max(40),
  icon: text('an icon', 8),
  title: text('a title', 60),
  meta: text('a short detail', 40),
  text: text('the details', 300),
});

export const colourFormSchema = z.object({
  role: text('who wears it', 40),
  name: text('a colour name', 60),
  hexes: z
    .array(z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a colour code such as #D8BE93'))
    .min(1, 'Add a colour')
    .max(2, 'Use 2 colours or fewer'),
});

export const noteFormSchema = z.object({ text: text('a note', 160), visible: z.boolean() });

const options = z
  .array(text('an answer', 60))
  .min(2, 'Add at least 2 answers')
  .max(4, 'Use 4 answers or fewer')
  .refine((all) => {
    const filled = all.filter(Boolean).map((option) => option.toLowerCase());
    return new Set(filled).size === filled.length;
  }, 'Two answers are the same');

export const quizFormSchema = z
  .object({
    question: text('a question', 120),
    options,
    correctIndex: z.number().int().min(0, 'Mark the right answer'),
    feedback: text('what they see after answering', 200),
  })
  .refine(({ options: all, correctIndex }) => correctIndex < all.length, {
    path: ['correctIndex'],
    message: 'Mark the right answer',
  });

export const likelyFormSchema = z.object({ question: text('a question', 80) });

export const predictionFormSchema = z.object({ question: text('a question', 120), options });

export const memoryFormSchema = z.object({
  title: text('a title', 60),
  text: text('the memory', 300),
  photo: photoSchema,
  day: z.iso.date('Enter a date'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a time'),
});

export const tabFormSchema = z.object({
  label: text('a name', 24),
  tip: text('a tip', 200),
});

export const quoteFormSchema = z.object({ quote: text('the quote', 160) });

export type StoryForm = z.output<typeof storyFormSchema>;
export type MomentForm = z.output<typeof momentFormSchema>;
export type SquadForm = z.output<typeof squadFormSchema>;
export type FaqForm = z.output<typeof faqFormSchema>;
export type TravelForm = z.output<typeof travelFormSchema>;
export type ColourForm = z.output<typeof colourFormSchema>;
export type NoteForm = z.output<typeof noteFormSchema>;
export type MemoryForm = z.output<typeof memoryFormSchema>;
export type TabForm = z.output<typeof tabFormSchema>;

/** Lists the couple can add to, reorder and delete from. */
export const listKinds = [
  'story',
  'moments',
  'squad',
  'faq',
  'travel',
  'colours',
  'notes',
  'quiz',
  'likely',
  'predictions',
] as const;
export type ListKind = (typeof listKinds)[number];

/** Every page of the Content section. The memory vault always has its six slots. */
export const contentBlocks = [
  'story',
  'memories',
  'moments',
  'squad',
  'faq',
  'travel',
  'colours',
  'notes',
] as const;
export const contentBlockSchema = z.enum(contentBlocks);
export type ContentBlock = (typeof contentBlocks)[number];

export const showSectionSchema = z.object({ block: contentBlockSchema, visible: z.boolean() });
/** The setting that turns a whole section off. */
export const sectionSetting = (block: ContentBlock) => `${block}Visible` as const;
/** A section shows until someone turns it off. */
export const isSectionShown = (settings: Record<string, unknown>, block: ContentBlock) =>
  settings[sectionSetting(block)] !== false;

const id = z.ulid();
const item = <Kind extends ListKind, Form extends z.ZodType>(kind: Kind, form: Form) =>
  z.object({ kind: z.literal(kind), id: id.optional(), form });

export const saveItemSchema = z.discriminatedUnion('kind', [
  item('story', storyFormSchema),
  item('moments', momentFormSchema),
  item('squad', squadFormSchema),
  item('faq', faqFormSchema),
  item('travel', travelFormSchema),
  item('colours', colourFormSchema),
  item('notes', noteFormSchema),
  item('quiz', quizFormSchema),
  item('likely', likelyFormSchema),
  item('predictions', predictionFormSchema),
]);
export type SaveItem = z.output<typeof saveItemSchema>;

const kind = z.enum(listKinds);
export const itemSchema = z.object({ kind, id });
export const reorderItemsSchema = z.object({ kind, ids: z.array(id).min(1).max(200) });

export const visibleKinds = [
  'story',
  'memories',
  'moments',
  'squad',
  'faq',
  'travel',
  'colours',
  'notes',
  'quiz',
  'likely',
] as const;
export type VisibleKind = (typeof visibleKinds)[number];
export const setVisibleSchema = z.object({
  kind: z.enum(visibleKinds),
  id,
  visible: z.boolean(),
});

export const saveMemorySchema = z.object({ id, form: memoryFormSchema });
/**
 * Photos can also be set from the checklist. The hero is a setting, so it has no id. The share
 * picture is saved with the sharing settings.
 */
export const photoFormSchema = z.object({ photo: photoSchema });
export const savePhotoSchema = z.object({
  target: z.enum(photoPurposes).exclude(['share']),
  id: id.optional(),
  form: photoFormSchema,
});
export type SavePhoto = z.output<typeof savePhotoSchema>;

export const saveTabSchema = z.object({ id, form: tabFormSchema });

export const unlockTime = ({ day, time }: Pick<MemoryForm, 'day' | 'time'>) => fromLagos(day, time);

/** What guests would see at the end of that day in Lagos. */
export const isOpenOn = (unlockAt: string, day: string) =>
  unlockAt <= new Date(Date.parse(fromLagos(day, '00:00')) + 86_399_999).toISOString();

/** Text in [brackets] still needs the couple. */
export const hasPlaceholder = (row: object): boolean =>
  Object.values(row)
    .flat()
    .some((value) => typeof value === 'string' && /\[[^\]]+\]/.test(value));

export const travelSearchSchema = z.object({ tab: z.enum(travelTabKeys).catch('road') });
export type TravelSearch = z.output<typeof travelSearchSchema>;
