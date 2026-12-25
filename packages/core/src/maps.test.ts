import { expect, it } from 'vitest';
import { googleMapsUrl } from './maps.ts';

it('searches for a place, whatever is in its name', () => {
  const url = new URL(googleMapsUrl('Sayo & Sons Hall, Akure'));
  expect(url.searchParams.get('query')).toBe('Sayo & Sons Hall, Akure');
  expect(url.searchParams.get('api')).toBe('1');
});
