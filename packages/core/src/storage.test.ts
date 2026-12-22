import { expect, it } from 'vitest';
import { FREE_TIER_BYTES, storageLimits } from './storage.ts';

it('keeps 1.5 GB of the free tier spare when every share is full', () => {
  const total = Object.values(storageLimits)
    .flatMap((shares) => Object.values(shares))
    .reduce((sum, bytes) => sum + bytes, 0);
  expect(FREE_TIER_BYTES - total).toBeGreaterThanOrEqual(1_500_000_000);
});
