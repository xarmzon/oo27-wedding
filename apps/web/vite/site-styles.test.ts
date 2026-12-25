import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, it } from 'vitest';

const src = resolve(import.meta.dirname, '../src');
const ui = resolve(import.meta.dirname, '../../../packages/ui/src');

const leftOut = [
  ...readFileSync(`${ui}/styles/site.css`, 'utf8').matchAll(/@source not "([^"]+)"/g),
].map(([, path = '']) => resolve(ui, 'styles', path));

function find(from: string, name: string) {
  const base = name.startsWith('.')
    ? resolve(dirname(from), name)
    : name.replace(/^@\//, `${src}/`).replace(/^@oo27\/ui\//, `${ui}/`);
  return [base, `${base}.tsx`, `${base}.ts`].find(
    (path) => /\.tsx?$/.test(path) && existsSync(path),
  );
}

/** Every file the public pages are made of. */
function publicFiles() {
  const pages = readdirSync(`${src}/routes/_public`).map((page) => `${src}/routes/_public/${page}`);
  const files = new Set([`${src}/routes/__root.tsx`, ...pages]);
  for (const file of files) {
    const code = readFileSync(file, 'utf8');
    for (const [, name = ''] of code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) {
      const found = find(file, name);
      if (found) files.add(found);
    }
  }
  return [...files];
}

it('the site’s stylesheet covers every file of the public pages', () => {
  const files = publicFiles();
  expect(files.length).toBeGreaterThan(40);
  expect(leftOut.every(existsSync)).toBe(true);
  const missing = files.filter(
    (file) =>
      leftOut.some((path) => file === path || file.startsWith(`${path}/`)) &&
      /className|cva\(/.test(readFileSync(file, 'utf8')),
  );
  expect(missing).toEqual([]);
});
