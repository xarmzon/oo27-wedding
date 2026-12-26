import { calculate } from '@oo27/core/calculations';
import type { OrderStatus, SignupStatus } from '@oo27/core/enums';
import { toIsoDay } from '@oo27/core/time';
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

/** Ofcom's made-up London numbers, so no vendor here is real. */
const fakeVendorPhone = (i: number) => `+4420794600${String(i).padStart(2, '0')}`;

/** Made-up spending: one budget that is over, one nearly used, and something overdue. */
function moneyRows(now: number, cardOf: (title: string) => string | undefined): Insert[] {
  const made = { isSample: true };
  const day = (daysAhead: number) => toIsoDay(new Date(now + daysAhead * DAY));
  const naira = (amount: number) => amount * 100;
  const list = [
    ['Reception hall', 'wedding', 'venue', 1, 1_500_000, 45, 'Sample Hall', [750_000, 250_000]],
    ['Food for guests', 'wedding', 'food', 300, 6_500, 120, 'Sample Kitchen', [500_000]],
    ['Drinks', 'wedding', 'drinks', 60, 9_000, 150, 'Sample Drinks', []],
    ['Hall decoration', 'wedding', 'decoration', 1, 900_000, 100, 'Sample Decor', [300_000]],
    ['Photos and film', 'wedding', 'photos', 1, 700_000, 20, 'Sample Studio', [350_000]],
    ['Live band', 'wedding', 'music', 1, 600_000, -4, 'Sample Band', [200_000]],
    ['Wedding gown', 'bride', 'none', 1, 850_000, 60, 'Sample Bridal', [850_000]],
    ['Make-up and gele', 'bride', 'none', 2, 120_000, 130, 'Sample Beauty', []],
    ['Agbada', 'groom', 'none', 1, 380_000, 75, 'Sample Tailor', [150_000]],
    ['Shoes', 'groom', 'none', 2, 65_000, null, null, []],
    ['Rings', 'wedding', 'rings', 2, 275_000, 30, 'Sample Jeweller', [300_000]],
    ['Souvenirs', 'wedding', 'souvenirs', 200, 1_800, null, null, []],
  ] as const;
  const line = (name: string, qty: number, price: number, perGuest = false) => ({
    id: ulid(now),
    name,
    qty,
    perGuest,
    unitPriceKobo: naira(price),
  });
  const plan = { side: 'wedding', guests: 300, ...made } as const;
  const calculations = [
    {
      id: ulid(now - 2 * DAY),
      name: 'Food for guests',
      category: 'food',
      adjustBps: 0,
      lines: [
        line('Main dish', 1, 4_500, true),
        line('Small chops', 1, 1_200, true),
        line('Cooks and waiters', 10, 20_000),
      ],
      ...plan,
    },
    {
      id: ulid(now - DAY),
      name: 'Food, buffet',
      category: 'food',
      lines: [line('Buffet', 1, 5_800, true), line('Cooks and waiters', 6, 20_000)],
      taskId: cardOf('Taste the menu'),
      adjustBps: -500,
      ...plan,
    },
    {
      id: ulid(now - 3 * DAY),
      name: 'Drinks by sign-ups',
      category: 'drinks',
      lines: [line('Bottles', 2, 600, true), line('Ice and coolers', 8, 7_500)],
      adjustBps: 1_000,
      ...plan,
      guests: null,
    },
  ] as const;
  const cards: Record<string, string> = {
    'Reception hall': 'Choose the hall',
    'Live band': 'Send the band their song list',
    'Wedding gown': 'Fit the wedding gown',
    Agbada: 'Fit the agbada',
  };
  const payer = ['groom', 'bride', 'both', 'groom_family', 'bride_family'] as const;
  const { totalKobo: calculationTotal } = calculate(calculations[0], 0);
  const expenses = list.map(([name, side, category, qty, price, due, vendor], i) => ({
    id: ulid(now - i * DAY),
    name,
    side,
    category,
    qty,
    unitPriceKobo: naira(price),
    dueOn: due === null ? null : day(due),
    vendor,
    phoneE164: vendor && fakeVendorPhone(i),
    bought: name === 'Wedding gown',
    taskId: cardOf(cards[name] ?? ''),
    ...(name === 'Food for guests' && {
      calculationId: calculations[0].id,
      estimateKobo: calculationTotal,
    }),
    ...made,
  }));
  return [
    { table: schema.calculations, rows: calculations },
    { table: schema.expenses, rows: expenses },
    {
      table: schema.expensePayments,
      rows: list.flatMap(([, , , , , , , paid], i) =>
        paid.map((amount, n) => ({
          expenseId: pick(expenses, i).id,
          amountKobo: naira(amount),
          paidOn: day(-10 - i * 9 + n * 5),
          paidBy: pick(payer, i + n),
          reference: `SAMPLE-${200 + i}${n}`,
          ...made,
        })),
      ),
    },
    {
      table: schema.budgets,
      rows: (
        [
          ['total', 9_000_000],
          ['side_wedding', 7_500_000],
          ['side_bride', 1_500_000],
          ['side_groom', 550_000],
          ['category_venue', 1_600_000],
          ['category_food', 2_400_000],
          ['category_decoration', 800_000],
        ] as const
      ).map(([scope, amount]) => ({ scope, amountKobo: naira(amount), ...made })),
    },
  ];
}

/** Made-up plans: something in every column, with one card late and one due this week. */
function boardRows(now: number) {
  const made = { isSample: true };
  const at = (daysAgo: number) => new Date(now - daysAgo * DAY).toISOString();
  const day = (daysAhead: number) => toIsoDay(new Date(now + daysAhead * DAY));
  const steps = (...texts: string[]) =>
    texts.map((text, i) => ({ id: ulid(now), text, done: i === 0 }));
  const cards = [
    {
      title: 'Choose the hall',
      status: 'in_review',
      priority: 'high',
      doer: 'both',
      dueOn: day(4),
      checklist: steps('Visit both halls', 'Ask about parking', 'Agree on a price'),
    },
    { title: 'Send the band their song list', status: 'todo', doer: 'bride', dueOn: day(-3) },
    { title: 'Taste the menu', status: 'todo', priority: 'high', doer: 'both', dueOn: day(20) },
    { title: 'Pick the souvenirs', status: 'todo', priority: 'low' },
    {
      title: 'Fit the agbada',
      side: 'groom',
      status: 'in_progress',
      doer: 'groom',
      dueOn: day(30),
    },
    {
      title: 'Fit the wedding gown',
      side: 'bride',
      status: 'blocked',
      waitingFor: 'The tailor to send a new date',
      doer: 'bride',
      dueOn: day(12),
    },
    {
      title: 'Book a bus for family',
      status: 'blocked',
      waitingFor: 'The final number of people',
      doer: 'someone_else',
      doerName: 'Sample cousin',
    },
    { title: 'Tell both families the date', status: 'done', doneAt: at(9), doer: 'both' },
  ] as const;
  const tasks = cards.map((card, i) => ({
    id: ulid(now - i * DAY),
    side: 'wedding' as const,
    ...card,
    ...made,
  }));
  const rows: Insert[] = [
    { table: schema.tasks, rows: tasks },
    {
      table: schema.notes,
      rows: [
        {
          text: 'Questions for the hall\nHow late can the music play?\nIs there a generator?',
          pinned: true,
          ...made,
        },
        { text: 'Colours we liked at the last party: deep plum with a soft pink.', ...made },
        {
          text: 'Ideas for the first dance\nSomething slow, then something everyone knows',
          ...made,
        },
      ],
    },
  ];
  return { rows, cardOf: (title: string) => tasks.find((task) => task.title === title)?.id };
}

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

  const board = boardRows(now);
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
    ...board.rows,
    ...moneyRows(now, board.cardOf),
  ];
}
