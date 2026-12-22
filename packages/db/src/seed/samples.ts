import type { OrderStatus, SignupStatus } from '@oo27/core/enums';
import seed from '../../../../docs/seed/seed.json' with { type: 'json' };
import * as schema from '../schema/index.ts';
import { ulid } from '../ulid.ts';
import type { Insert } from './sql.ts';

type ContentIds = { packages: string[]; likely: string[]; predictions: string[] };

const DAY = 86_400_000;
const firstNames =
  'Tolu Wisdom Bisi Dami Femi Ada Chidi Kemi Segun Ngozi Bola Yemi Zainab Emeka Funke Ibrahim Sade Uche Tunde Halima'.split(
    ' ',
  );
const lastNames = 'Adeyemi Okafor Bello Balogun Eze Lawal Ojo Danjuma'.split(' ');

const pick = <T>(list: readonly T[], i: number): T => {
  const item = list[i % list.length];
  if (item === undefined) throw new Error('Nothing to pick from');
  return item;
};

/** Ofcom keeps +44 7700 900000–900999 for drama, so these can never reach a real person. */
const fakePhone = (i: number) => `+447700900${String(i).padStart(3, '0')}`;
const voter = (i: number) => `sample-voter-${i}`;

/** Made-up guests for trying out the admin. Every row has isSample set. */
export function sampleRows(ids: ContentIds, now: number): Insert[] {
  const at = (daysAgo: number) => {
    const createdAt = new Date(now - daysAgo * DAY).toISOString();
    return { createdAt, updatedAt: createdAt, isSample: true };
  };

  const signupStatus: SignupStatus[] = ['interested', 'interested', 'invited', 'confirmed'];
  const signups = Array.from({ length: 40 }, (_, i) => ({
    id: ulid(now - i * DAY),
    name: `${pick(firstNames, i)} ${pick(lastNames, i * 3 + Math.floor(i / 20))}`,
    phoneE164: i % 7 === 6 ? null : fakePhone(i),
    partySize: 1 + ((i * 5) % 6),
    fromCity: pick(seed.signup.fromOptions, i * 2 + Math.floor(i / 7)),
    whatsappOptIn: i % 7 !== 6 && i % 3 !== 0,
    status: i % 13 === 12 ? ('declined' as const) : pick(signupStatus, i),
    ...at(i * 1.4),
  }));
  // Two likely duplicates: the same phone, and the same name and city.
  const [first, second] = signups;
  if (first && second) {
    Object.assign(pick(signups, 20), { phoneE164: first.phoneE164 });
    Object.assign(pick(signups, 21), { name: second.name, fromCity: second.fromCity });
  }

  const orderStatus: OrderStatus[] = ['reserved', 'reserved', 'paid', 'ready', 'collected'];
  const orders = Array.from({ length: 15 }, (_, i) => {
    const status = i === 14 ? ('cancelled' as const) : pick(orderStatus, i);
    const packageIndex = i % ids.packages.length;
    const unitPriceKobo = pick(seed.asoPackages, packageIndex).priceKobo;
    const qty = 1 + (i % 4);
    const totalKobo = unitPriceKobo * qty;
    const settled = status === 'paid' || status === 'ready' || status === 'collected';
    const guest = pick(signups, i);
    return {
      signupId: guest.id,
      name: guest.name,
      phoneE164: fakePhone(i),
      packageId: pick(ids.packages, packageIndex),
      qty,
      unitPriceKobo,
      totalKobo,
      status,
      // One reserved order is part paid, to show an outstanding balance.
      amountPaidKobo: settled ? totalKobo : i === 1 ? Math.floor(totalKobo / 2) : 0,
      paymentRef: settled ? `SAMPLE-${100 + i}` : null,
      paidAt: settled ? new Date(now - i * DAY).toISOString() : null,
      ...at(i * 1.5),
    };
  });

  const messages = [
    ...seed.sampleWishes.map(({ message }) => message),
    'So happy for you both. See you in Akure!',
    'God bless your new home.',
    'I knew it from the first maths lesson.',
    'Wishing you a lifetime of laughter.',
    'Your love story made me cry.',
    'Ayọ̀ yín kò ní lópin.',
    'WIN FREE CASH at this link now!!!',
    'Click here for cheap loans',
  ];
  const wishes = messages.map((message, i) => ({
    name: pick(firstNames, i),
    message,
    flagged: i >= 8,
    status: i < 5 ? ('approved' as const) : ('pending' as const),
    ...at(i),
  }));

  const songs = [
    ...seed.sampleSongs.map((song) => ({ ...song, status: 'approved' as const })),
    { title: 'Assurance (Live)', artist: 'Davido', votes: 2, status: 'pending' as const },
    { title: 'You Are The Reason', artist: 'Calum Scott', votes: 0, status: 'pending' as const },
  ].map((song, i) => ({ ...song, id: ulid(), suggestedBy: pick(firstNames, i), ...at(i) }));

  /** Spreads votes over the options, one voter each. */
  const votes = (counts: readonly number[]) =>
    counts.flatMap((count, option) => Array.from({ length: count }, () => option));

  return [
    { table: schema.signups, rows: signups },
    { table: schema.asoOrders, rows: orders },
    { table: schema.wishes, rows: wishes },
    { table: schema.songs, rows: songs },
    {
      table: schema.songVotes,
      rows: songs.flatMap((song) =>
        Array.from({ length: song.votes }, (_, i) => ({
          songId: song.id,
          voterHash: voter(i),
          ...at(1),
        })),
      ),
    },
    {
      // A fifth of the design's sample votes keeps the split and saves D1's daily writes.
      table: schema.likelyVotes,
      rows: seed.likely.flatMap(({ sampleVotes }, q) =>
        votes(sampleVotes.map((count) => Math.round(count / 5))).map((choice, i) => ({
          questionId: pick(ids.likely, q),
          choice,
          voterHash: voter(i),
          ...at(2),
        })),
      ),
    },
    {
      table: schema.predictionVotes,
      rows: seed.predictions.flatMap(({ sampleCounts }, p) =>
        votes(sampleCounts).map((optionIndex, i) => ({
          predictionId: pick(ids.predictions, p),
          optionIndex,
          voterHash: voter(i),
          ...at(3),
        })),
      ),
    },
    {
      table: schema.scores,
      rows: (['quiz', 'puzzle', 'memory'] as const).flatMap((game) =>
        seed.sampleScores[game].map(([nickname, value], i) => ({
          game,
          nickname: String(nickname),
          value: Number(value),
          better: game === 'quiz' ? 'high' : 'low',
          voterHash: voter(i),
          ...at(i),
        })),
      ),
    },
  ];
}
