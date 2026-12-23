import { expect, it } from 'vitest';
import { heavyImages } from './image-limit.ts';

it('names only the images over 200 KB', () => {
  expect(
    heavyImages([
      { fileName: 'assets/couple.webp', source: new Uint8Array(240_000) },
      { fileName: 'assets/couple.avif', source: new Uint8Array(200_000) },
      { fileName: 'assets/index.css', source: 'a'.repeat(300_000) },
    ]),
  ).toEqual(['assets/couple.webp is 240 KB']);
});
