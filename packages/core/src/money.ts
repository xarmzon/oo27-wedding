import { z } from 'zod';

/** Money is always a whole number of kobo (₦1 = 100 kobo). */
export const koboSchema = z.int().nonnegative();

const wholeNaira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const nairaAndKobo = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' });

/** Formats kobo as naira, showing the kobo part only when there is one. */
export function formatNaira(kobo: number): string {
  if (!Number.isSafeInteger(kobo)) {
    throw new RangeError(`Expected a whole number of kobo, got ${kobo}`);
  }
  return (kobo % 100 === 0 ? wholeNaira : nairaAndKobo).format(kobo / 100);
}
