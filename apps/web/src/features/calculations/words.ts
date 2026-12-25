import type { Calculation, calculate } from '@oo27/core/calculations';
import { formatNaira } from '@oo27/core/money';

type Sum = ReturnType<typeof calculate>;

/** What the total rests on, such as “₦6,000 for each of 300 guests”. */
export function eachText(
  { eachKobo, guests, isByGuest }: Sum,
  { guests: typed }: Pick<Calculation, 'guests'>,
) {
  if (!isByGuest) return null;
  if (eachKobo === null) return 'Nobody has signed up yet, so what is for each guest counts as ₦0.';
  const people = guests === 1 ? 'guest' : 'guests';
  return typed === null
    ? `${formatNaira(eachKobo)} for each of the ${guests.toLocaleString('en-GB')} ${people} signed up so far`
    : `${formatNaira(eachKobo)} for each of ${guests.toLocaleString('en-GB')} ${people}`;
}

export const adjustText = (adjustBps: number) =>
  `${Math.abs(adjustBps) / 100}% ${adjustBps < 0 ? 'discount' : 'extra'}`;

export const signedNaira = (kobo: number) =>
  `${kobo < 0 ? '−' : '+'}${formatNaira(Math.abs(kobo))}`;
