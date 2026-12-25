import { type ListKind, listKinds, type SaveItem, saveItemSchema } from '@oo27/core/content';
import { noPhoto } from '@oo27/core/photos';
import { type Db, schema } from '@oo27/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import seed from '../../../../../docs/seed/seed.json' with { type: 'json' };
import {
  listContent,
  removeItem,
  reorderItems,
  restoreItem,
  saveItem,
  saveMemory,
  savePhoto,
  saveQuote,
  saveTab,
  setVisible,
  showSection,
} from './content.ts';
import { createTestDb } from './test-db.ts';

const { auditLog, memories, settings, travelTabs } = schema;
const actor = 'kayode@example.com';

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(async () => {
  await db.batch([
    db.delete(schema.quizQuestions),
    db.delete(schema.likelyQuestions),
    db.delete(schema.predictions),
    db.delete(schema.storyMilestones),
    db.delete(schema.moments),
    db.delete(schema.squadMembers),
    db.delete(schema.faqs),
    db.delete(schema.travelItems),
    db.delete(schema.colours),
    db.delete(schema.loveNotes),
    db.delete(memories),
    db.delete(travelTabs),
    db.delete(settings),
    db.delete(auditLog),
  ]);
});

const forms = {
  story: { eyebrow: '2025', title: 'The question', text: 'She said yes.', photo: noPhoto },
  moments: { caption: 'Lagos', photo: noPhoto },
  squad: { role: 'Best man', name: 'Tobi', line: 'Day one', photo: noPhoto, visible: true },
  faq: { question: 'When?', answer: 'June', visible: true },
  travel: { tabKey: 'road', cityKey: '', icon: 'LA', title: 'Lagos', meta: '5 hrs', text: 'Go' },
  colours: { role: 'Guests', name: 'Blue', hexes: ['#B7D3EC'] },
  notes: { text: 'Laugh often', visible: true },
  quiz: { question: 'Where?', options: ['Ilorin', 'Akure'], correctIndex: 1, feedback: 'Akure!' },
  likely: { question: '…be late?' },
  predictions: { question: 'The cake?', options: ['Vanilla', 'Chocolate', 'Red velvet'] },
};
const item = (kind: ListKind, id?: string, change = {}): SaveItem =>
  saveItemSchema.parse({ kind, id, form: { ...forms[kind], ...change } });

const withoutPhoto = (form: object) =>
  Object.fromEntries(Object.entries(form).filter(([key]) => key !== 'photo'));
const rows = async (kind: ListKind) => (await listContent(db))[kind];
const actions = async () => (await db.select().from(auditLog)).map(({ action }) => action);

// The quiz refuses to go under one game's worth of questions. See games.test.ts.
describe.each(listKinds.filter((kind) => kind !== 'quiz'))('%s', (kind) => {
  it('can be added, edited, moved, deleted and brought back', async () => {
    await saveItem(db, actor, item(kind));
    await saveItem(db, actor, item(kind));
    const [first, second] = (await rows(kind)).map(({ id }) => id);
    if (!first || !second) throw new Error('Nothing was added');

    expect(await saveItem(db, actor, item(kind, first))).toBe(true);
    expect((await rows(kind))[0]).toMatchObject(
      kind === 'travel' ? { ...forms.travel, cityKey: null } : withoutPhoto(forms[kind]),
    );

    await reorderItems(db, actor, kind, [second, first]);
    expect((await rows(kind)).map(({ id }) => id)).toEqual([second, first]);

    await removeItem(db, actor, kind, second);
    expect(await rows(kind)).toHaveLength(1);
    expect(await saveItem(db, actor, item(kind, second))).toBe(false);
    await restoreItem(db, actor, kind, second);
    expect((await rows(kind)).map(({ id }) => id)).toEqual([second, first]);

    expect(await actions()).toEqual(['create', 'create', 'update', 'reorder', 'delete', 'restore']);
  });
});

it('moves one travel tab without touching another', async () => {
  for (const tabKey of ['road', 'air', 'road']) {
    await saveItem(db, actor, item('travel', undefined, { tabKey, title: `${tabKey} item` }));
  }
  const before = await listContent(db);
  const road = before.travel.filter(({ tabKey }) => tabKey === 'road').map(({ id }) => id);
  const air = before.travel.find(({ tabKey }) => tabKey === 'air');
  await reorderItems(db, actor, 'travel', road.toReversed());
  const after = (await listContent(db)).travel;
  expect(after.filter(({ tabKey }) => tabKey === 'road').map(({ id }) => id)).toEqual(
    road.toReversed(),
  );
  expect(after.find(({ id }) => id === air?.id)?.sort).toBe(air?.sort);
});

it.each(['story', 'moments', 'squad', 'faq', 'travel', 'colours', 'notes'] as const)(
  'hides and shows one card: %s',
  async (kind) => {
    await saveItem(db, actor, item(kind));
    const [row] = (await listContent(db))[kind];
    for (const visible of [false, true]) {
      await setVisible(db, actor, { kind, id: row?.id ?? '', visible });
      expect((await listContent(db))[kind][0]?.visible).toBe(visible);
    }
    expect(await actions()).toEqual(['create', 'hide', 'show']);
  },
);

it('hides a memory', async () => {
  const [row] = await db
    .insert(memories)
    .values({ n: 1, title: 'A', text: 'B', unlockAt: '2026-12-14T23:00:00.000Z' })
    .returning();
  await setVisible(db, actor, { kind: 'memories', id: row?.id ?? '', visible: false });
  expect((await listContent(db)).memories[0]?.visible).toBe(false);
  expect(await db.select().from(auditLog)).toMatchObject([{ action: 'hide', entity: 'memory' }]);
});

it('saves when a memory opens in Lagos time', async () => {
  const [row] = await db
    .insert(memories)
    .values({ n: 1, title: 'A', text: 'B', unlockAt: '2026-12-14T23:00:00.000Z' })
    .returning({ id: memories.id });
  const form = {
    title: 'The night class',
    text: 'Small GLT',
    day: '2027-01-26',
    time: '08:00',
    photo: noPhoto,
  };
  expect(await saveMemory(db, actor, row?.id ?? '', form)).toBe(true);
  expect(await saveMemory(db, actor, 'nope', form)).toBe(false);
  expect((await listContent(db)).memories[0]).toMatchObject({
    n: 1,
    title: 'The night class',
    unlockAt: '2027-01-26T07:00:00.000Z',
  });
});

it('saves a travel tab and the quote', async () => {
  const [tab] = await db
    .insert(travelTabs)
    .values({ key: 'road', label: 'By road', tip: 'Go early' })
    .returning({ id: travelTabs.id });
  await saveTab(db, actor, tab?.id ?? '', { label: 'Driving', tip: 'Go on Friday' });
  await saveQuote(db, actor, 'Two names.');
  await saveQuote(db, actor, 'Two names. One Oluwa.');
  const content = await listContent(db);
  expect(content.travelTabs[0]).toMatchObject({ label: 'Driving', tip: 'Go on Friday' });
  expect(content.quote).toBe('Two names. One Oluwa.');
  expect(await db.select().from(settings).where(eq(settings.key, 'storyQuote'))).toHaveLength(1);
});

it('shows every section until it is turned off', async () => {
  const hidden = async () => (await listContent(db)).hiddenSections;
  expect(await hidden()).toEqual([]);
  await showSection(db, actor, 'story', false);
  await showSection(db, actor, 'faq', false);
  expect(await hidden()).toEqual(['story', 'faq']);
  await showSection(db, actor, 'story', true);
  expect(await hidden()).toEqual(['faq']);
});

it('sets a photo on an item, a puzzle slot and the hero', async () => {
  const photo = { key: 'content/story/01MAFR6215SE95MC8TEC0CVH5F.webp', alt: 'Us by the lake' };
  const row = { imageKey: photo.key, imageAlt: photo.alt };
  await saveItem(db, actor, item('story', undefined, { photo }));
  const [story] = (await listContent(db)).story;
  expect(story).toMatchObject(row);

  const save = (target: 'story' | 'puzzle' | 'hero', id?: string, value = photo) =>
    savePhoto(db, actor, { target, id, form: { photo: value } });
  await save('story', story?.id, noPhoto);
  expect((await listContent(db)).story[0]).toMatchObject({ imageKey: null, imageAlt: '' });

  const [slot] = await db.insert(schema.puzzleImages).values({ slot: 1 }).returning();
  await save('puzzle', slot?.id);
  await save('hero');
  expect(await save('puzzle', 'nope')).toBe(false);
  const content = await listContent(db);
  expect(content.puzzle[0]).toMatchObject(row);
  expect(content.hero).toEqual(photo);
});

it('accepts everything in the approved design', () => {
  const all = [
    ...seed.storyMilestones.map((form) => ({ kind: 'story', form: { ...form, photo: noPhoto } })),
    ...seed.moments.map((form) => ({ kind: 'moments', form: { ...form, photo: noPhoto } })),
    ...seed.squad.map((form) => ({
      kind: 'squad',
      form: { ...form, photo: noPhoto, visible: true },
    })),
    ...seed.faq.map((form) => ({ kind: 'faq', form: { ...form, visible: true } })),
    ...seed.loveNotes.map((form) => ({ kind: 'notes', form: { ...form, visible: true } })),
    ...seed.quiz.map((form) => ({
      kind: 'quiz',
      form: { ...form, correctIndex: form.options.indexOf(form.correct) },
    })),
    ...seed.likely.map((form) => ({ kind: 'likely', form })),
    ...seed.predictions.map((form) => ({ kind: 'predictions', form })),
    ...seed.colours.map((form) => ({ kind: 'colours', form: { ...form, hexes: form.hex } })),
    ...seed.travel.flatMap(({ items }) =>
      items.map((form) => ({
        kind: 'travel',
        form: { ...form, tabKey: 'road', cityKey: form.key },
      })),
    ),
  ];
  for (const entry of all)
    expect(saveItemSchema.safeParse(entry).error, entry.kind).toBeUndefined();
});
