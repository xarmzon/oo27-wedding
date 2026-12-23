import { Buffer } from 'node:buffer';
import type { Plugin } from 'vite';

const LIMIT = 200_000;

type File = { fileName: string; source: string | Uint8Array };

export const heavyImages = (files: File[]) =>
  files
    .filter(({ fileName }) => /\.(avif|webp|jpe?g|png|svg)$/.test(fileName))
    .map(({ fileName, source }) => ({ fileName, bytes: Buffer.byteLength(source) }))
    .filter(({ bytes }) => bytes > LIMIT)
    .map(({ fileName, bytes }) => `${fileName} is ${Math.round(bytes / 1000)} KB`);

/** Stops the build when a picture that ships with the site is too heavy. See docs/STORAGE.md. */
export function imageLimit(): Plugin {
  return {
    name: 'oo27:image-limit',
    apply: 'build',
    generateBundle(_, bundle) {
      const heavy = heavyImages(Object.values(bundle).filter((file) => file.type === 'asset'));
      if (heavy.length > 0) this.error(`Images must stay under 200 KB: ${heavy.join(', ')}`);
    },
  };
}
