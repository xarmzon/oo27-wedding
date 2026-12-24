import { describe, expect, it } from 'vitest';
import { isInsideApp, phoneFrom } from './phone.ts';

const iphone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const mac =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const android =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';

describe('phoneFrom', () => {
  it.each([
    ['an iPhone', iphone, 5, 'iphone'],
    ['an iPad', mac, 5, 'iphone'],
    ['a Mac', mac, 0, null],
    ['an Android phone', android, 5, 'android'],
  ])('knows %s', (_, userAgent, touchPoints, expected) => {
    expect(phoneFrom(userAgent, touchPoints)).toBe(expected);
  });
});

it('knows a browser inside another app', () => {
  expect(isInsideApp(iphone)).toBe(false);
  expect(isInsideApp(android)).toBe(false);
  expect(isInsideApp(`${iphone} Instagram 400.0.0`)).toBe(true);
  expect(isInsideApp(android.replace('; K)', '; K; wv)'))).toBe(true);
});
