import { expect, it } from 'vitest';
import { findNavItem } from './nav.ts';

it.each([
  ['/admin', 'Dashboard'],
  ['/admin/', 'Dashboard'],
  ['/admin/guests', 'Guests'],
  ['/admin/money', 'Money'],
  ['/admin/calculations', 'Calculations'],
  ['/admin/board', 'Board'],
  ['/admin/content/story', 'Content'],
  ['/admin/guests-of-honour', 'Dashboard'],
])('%s belongs to %s', (path, label) => {
  expect(findNavItem(path).label).toBe(label);
});
