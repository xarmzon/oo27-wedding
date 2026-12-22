import { describe, expect, it } from 'vitest';
import { formatNaira, koboSchema } from './money.ts';

describe('formatNaira', () => {
  it('groups thousands and drops empty kobo', () => {
    expect(formatNaira(4_500_000)).toBe('₦45,000');
    expect(formatNaira(0)).toBe('₦0');
  });

  it('keeps kobo when there are any', () => {
    expect(formatNaira(4_500_050)).toBe('₦45,000.50');
  });

  it('refuses fractions of a kobo', () => {
    expect(() => formatNaira(10.5)).toThrow(RangeError);
    expect(() => formatNaira(Number.NaN)).toThrow(RangeError);
  });
});

describe('koboSchema', () => {
  it('accepts whole, non-negative amounts only', () => {
    expect(koboSchema.safeParse(3_500_000).success).toBe(true);
    expect(koboSchema.safeParse(-1).success).toBe(false);
    expect(koboSchema.safeParse(1.5).success).toBe(false);
  });
});
