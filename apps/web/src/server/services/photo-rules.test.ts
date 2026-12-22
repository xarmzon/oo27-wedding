import { readFileSync } from 'node:fs';
import {
  fitWithin,
  isPhotoKey,
  photoSchema,
  readImage,
  stripJpegMetadata,
  UPLOADING,
} from '@oo27/core/photos';
import { expect, it } from 'vitest';

const asset = (name: string) =>
  new Uint8Array(readFileSync(new URL(`../../../../../design/assets/${name}`, import.meta.url)));
const key = 'content/story/01MAFR6215SE95MC8TEC0CVH5F.webp';

const chunk = (name: string, data: number[]) => [
  ...new TextEncoder().encode(name),
  data.length,
  0,
  0,
  0,
  ...data,
  ...(data.length % 2 ? [0] : []),
];
const webp = (...chunks: number[][]) =>
  new Uint8Array([...chunk('RIFF', []), ...new TextEncoder().encode('WEBP'), ...chunks.flat()]);
const vp8x = chunk('VP8X', [8, 0, 0, 0, 0xff, 0x09, 0, 0x7f, 0x07, 0]);

it('reads the size of real photos', () => {
  expect(readImage(asset('couple-green.jpg'))).toMatchObject({ type: 'image/jpeg' });
  expect(readImage(asset('bouquet-watercolour.webp'))).toMatchObject({ type: 'image/webp' });
  expect(readImage(webp(vp8x))).toEqual({
    type: 'image/webp',
    width: 2560,
    height: 1920,
    hasMetadata: false,
  });
});

it('notices camera details, which can hold a location', () => {
  expect(readImage(webp(vp8x, chunk('EXIF', [1, 2, 3])))?.hasMetadata).toBe(true);
  const jpeg = asset('couple-green.jpg');
  const exif = [0xff, 0xe1, 0, 8, 0x45, 0x78, 0x69, 0x66, 0, 0];
  const tagged = new Uint8Array([...jpeg.subarray(0, 2), ...exif, ...jpeg.subarray(2)]);
  expect(readImage(tagged)?.hasMetadata).toBe(true);
  expect(stripJpegMetadata(tagged)).toEqual(new Uint8Array(jpeg));
});

it.each([
  ['a PNG', asset('oo27-plum.png')],
  ['text', new TextEncoder().encode('<script>alert(1)</script>')],
  ['nothing', new Uint8Array()],
  ['half a JPEG header', asset('couple-green.jpg').subarray(0, 40)],
  ['a WebP that ends early', webp(vp8x).subarray(0, 24)],
])('refuses %s', (_, bytes) => {
  expect(readImage(bytes)).toBeNull();
});

it('shrinks to the longest side, and never enlarges', () => {
  expect(fitWithin(4000, 3000, 2560)).toEqual({ width: 2560, height: 1920 });
  expect(fitWithin(3000, 6000, 2560)).toEqual({ width: 1280, height: 2560 });
  expect(fitWithin(800, 600, 2560)).toEqual({ width: 800, height: 600 });
});

it('only knows its own keys', () => {
  expect(isPhotoKey(key)).toBe(true);
  expect(isPhotoKey('content/story/../secret.webp')).toBe(false);
  expect(isPhotoKey(`x${key}`)).toBe(false);
});

it('needs a description with a photo, and a finished upload', () => {
  const errors = (photo: object) =>
    photoSchema.safeParse(photo).error?.issues.map(({ message }) => message);
  expect(errors({ key: '', alt: '' })).toBeUndefined();
  expect(errors({ key, alt: 'Us by the lake' })).toBeUndefined();
  expect(errors({ key, alt: ' ' })).toEqual(['Say what the photo shows']);
  expect(errors({ key: UPLOADING, alt: 'Us' })).toEqual(['Wait for the photo to finish']);
});
