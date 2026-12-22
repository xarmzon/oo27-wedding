import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const files = readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' }).filter(
  (name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name),
);

it.each(files)('every server function in %s requires an admin', (file) => {
  const source = readFileSync(join(import.meta.dirname, file), 'utf8').replace(/\s+/g, '');
  const functions = source.match(/createServerFn\(/g) ?? [];
  const guarded = source.match(/createServerFn\([^)]*\)\.middleware\(\[requireAdmin[\],]/g) ?? [];
  expect(guarded.length).toBe(functions.length);
});
