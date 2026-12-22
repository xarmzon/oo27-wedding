import type { SavePhoto } from '@oo27/core/content';
import { noPhoto, type Photo, toPhoto } from '@oo27/core/photos';
import type { Content } from '../content/queries.ts';

export type PhotoSlot = { target: SavePhoto['target']; id?: string; name: string; photo: Photo };
type Group = { title: string; hint: string; slots: PhotoSlot[] };
type Row = { id: string; imageKey: string | null; imageAlt: string };

const slots = <Item extends Row>(
  target: SavePhoto['target'],
  rows: Item[],
  nameOf: (row: Item) => string,
): PhotoSlot[] =>
  rows.map((row) => ({ target, id: row.id, name: nameOf(row), photo: toPhoto(row) }));

export const puzzleGroup = (content: Content): Group => ({
  title: 'Photo puzzle',
  hint: 'Upright photos, with faces near the top.',
  slots: slots('puzzle', content.puzzle, ({ slot }) => `Puzzle ${slot}`),
});

/** Every place on the site that shows one of the couple's photos. */
export const photoGroups = (content: Content): Group[] => [
  {
    title: 'Top of the site',
    hint: 'A wide photo, with space around you both.',
    slots: [{ target: 'hero', name: 'Main photo', photo: content.hero ?? noPhoto }],
  },
  {
    title: 'Our story',
    hint: 'One for each milestone.',
    slots: slots('story', content.story, ({ title }) => title),
  },
  {
    title: 'Memory vault',
    hint: 'Guests can’t see these before each memory opens.',
    slots: slots('memories', content.memories, ({ title }) => title),
  },
  {
    title: 'Moments',
    hint: 'Upright photos work best.',
    slots: slots('moments', content.moments, ({ caption }) => caption),
  },
  {
    title: 'Squad',
    hint: 'Upright photos work best.',
    slots: slots('squad', content.squad, ({ name, role }) => `${name}, ${role}`),
  },
  puzzleGroup(content),
];

export const countPhotos = (content: Content) => {
  const all = photoGroups(content).flatMap((group) => group.slots);
  const added = all.filter(({ photo }) => photo.key).length;
  return { total: all.length, added, missing: all.length - added };
};
