import { afterEach, expect, it, vi } from 'vitest';
import { isBuildToken } from '../src/server/build-token.ts';
import { pullContent, readContent } from './site-content.ts';

afterEach(() => vi.unstubAllGlobals());

const site = 'https://example.com';
const answer = (status: number, body: unknown = {}) =>
  vi.fn<typeof fetch>().mockImplementation(async () => Response.json(body, { status }));

it('accepts only the right token', async () => {
  expect(await isBuildToken('secret', 'secret')).toBe(true);
  expect(await isBuildToken('Secret', 'secret')).toBe(false);
  expect(await isBuildToken(null, 'secret')).toBe(false);
  expect(await isBuildToken('', '')).toBe(false);
  expect(await isBuildToken('undefined', undefined)).toBe(false);
});

it('uses the approved design without a token', async () => {
  const fetch = answer(200);
  vi.stubGlobal('fetch', fetch);
  const content = await readContent({}, site);
  expect(content.takenAt).toBeNull();
  expect(content.story).toHaveLength(6);
  expect(fetch).not.toHaveBeenCalled();
});

it('takes the live content, and fills in parts the live site doesn’t know yet', async () => {
  vi.stubGlobal('fetch', answer(200, { takenAt: '2027-01-01T00:00:00.000Z', faq: [] }));
  const content = await readContent({ BUILD_TOKEN: 'secret' }, site);
  expect(content.takenAt).toBe('2027-01-01T00:00:00.000Z');
  expect(content.faq).toEqual([]);
  expect(content.quiz).toHaveLength(15);
});

it('stops the build when the content can’t be read', async () => {
  const down = answer(503);
  vi.stubGlobal('fetch', down);
  await expect(pullContent(site, 'secret', 0)).rejects.toThrow('it answered 503');
  expect(down).toHaveBeenCalledTimes(3);

  const refused = answer(401);
  vi.stubGlobal('fetch', refused);
  await expect(pullContent(site, 'wrong', 0)).rejects.toThrow('it answered 401');
  expect(refused).toHaveBeenCalledTimes(1);
});
