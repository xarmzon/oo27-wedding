import { z } from 'zod';
import { type Game, games } from './enums.ts';
import { PER_GAME } from './games.ts';
import { songFormSchema } from './moderation.ts';
import { normalisePhone } from './phone.ts';

const line = (what: string, max: number) =>
  z.string().trim().min(1, `Enter ${what}`).max(max, `Use ${max} characters or fewer`);
const name = line('your name', 80);
const phone = z.string().trim().max(40, 'Enter a full number');
const badPhone = 'Enter a full number, such as 0803 123 4567';

const id = z.ulid();
const count = z.number().int().min(0);
const page = z.coerce.number().int().min(1).max(1000).catch(1);

/** From the Turnstile widget. It proves a person sent the form, and works once. */
const turnstile = z.string().min(1, 'Wait a moment, then try again').max(2048);

/**
 * A random ID the browser keeps, so one person votes once. Several people can use one phone, and each
 * votes with an ID of their own. The server stores only a hash of it.
 */
const device = z.uuid();

export const WISHES_PER_PAGE = 20;
export const SONGS_SHOWN = 50;
export const TOP_SCORES = 10;
export const PHOTOS_PER_DEVICE = 30;
/** In one order. */
export const MOST_ASO_EBI = 20;

const guest = z.object({
  name,
  phone: phone.transform((value, context) => {
    if (value === '') return null;
    const known = normalisePhone(value);
    if (!known) context.addIssue({ code: 'custom', message: badPhone });
    return known;
  }),
  /** The couple can set a lower limit, which the server checks. */
  partySize: z.number().int().min(1, 'At least 1 person').max(20, 'No more than 20 people'),
  fromCity: z
    .string()
    .trim()
    .min(1, 'Choose where you’re coming from')
    .max(40, 'Use 40 characters or fewer'),
  whatsappOptIn: z.boolean(),
});
const canUpdate = (form: { whatsappOptIn: boolean; phone: string | null }) =>
  !form.whatsappOptIn || form.phone !== null;
const noNumber = { path: ['phone'], message: 'Enter your number, or switch updates off' };

/** What the guest fills in. */
export const joinFormSchema = guest.refine(canUpdate, noNumber);
export type JoinForm = z.input<typeof joinFormSchema>;

/** With the `id` of an earlier sign-up, it changes that one. Only that guest's browser knows it. */
export const joinSchema = guest
  .extend({ id: id.optional(), turnstile })
  .refine(canUpdate, noNumber);

/** What the guest fills in to order aso-ebi. */
export const reserveFormSchema = z.object({
  packageId: id,
  qty: z.number().int().min(1, 'At least 1').max(MOST_ASO_EBI, `No more than ${MOST_ASO_EBI}`),
  name,
  phone: phone.transform((value, context) => {
    const known = normalisePhone(value);
    if (known) return known;
    context.addIssue({ code: 'custom', message: value ? badPhone : 'Enter your number' });
    return z.NEVER;
  }),
});
export type ReserveForm = z.input<typeof reserveFormSchema>;

/** With the `id` of an earlier order, it changes that one. Only that guest's browser knows it. */
export const orderSchema = reserveFormSchema.extend({ id: id.optional(), turnstile });

export const wishSchema = z.object({ name, message: line('your wish', 500), turnstile });

/** Suggesting a song also votes for it. A song already on the list only gets the vote. */
export const suggestSongSchema = z.object({
  title: songFormSchema.shape.title,
  artist: z
    .string()
    .trim()
    .max(120, 'Use 120 characters or fewer')
    .transform((artist) => artist || 'Unknown artist'),
  suggestedBy: z.string().trim().max(80, 'Use 80 characters or fewer'),
  device,
  turnstile,
});

/** The best and worst score each game can really give. */
const scoreRange = {
  quiz: { min: 0, max: PER_GAME.max },
  puzzle: { min: 8, max: 9_999 },
  memory: { min: 10, max: 3_600 },
} as const satisfies Record<Game, { min: number; max: number }>;

/** Quiz scores are right answers, puzzle scores are moves and memory scores are seconds. */
export function isPossibleScore(game: Game, value: number, perGame: number = PER_GAME.max) {
  const { min, max } = scoreRange[game];
  return value >= min && value <= (game === 'quiz' ? Math.min(max, perGame) : max);
}

const nickname = line('a nickname', 20);
/** What the guest fills in after the first game. */
export const nicknameFormSchema = z.object({ nickname });

export const scoreSchema = z
  .object({
    game: z.enum(games),
    nickname,
    value: z.number().int(),
    device,
    turnstile,
  })
  .refine(({ game, value }) => isPossibleScore(game, value), {
    path: ['value'],
    message: 'That score isn’t possible',
  });

/** Sent as a form with the photo in `photo`, already shrunk as docs/STORAGE.md says. */
export const sendPhotoSchema = z.object({
  uploaderName: z.string().trim().max(80, 'Use 80 characters or fewer'),
  device,
  turnstile,
});

const wish = z.object({ id, name: z.string(), message: z.string(), createdAt: z.string() });
const song = z.object({ id, title: z.string(), artist: z.string(), votes: count });
const review = z.object({ status: z.enum(['pending', 'approved']) });

/** About how many are coming, such as “200–249”. Null when nobody is yet. */
const going = z.string().nullable();

/** What changes between publishes, so the page asks for it after it loads. */
const live = z.object({
  now: z.string(),
  going,
  /** Only the open ones. A page built earlier can’t hold their words or photo. */
  memories: z.array(
    z.object({
      n: z.number().int(),
      title: z.string(),
      text: z.string(),
      imageKey: z.string().nullable(),
      imageAlt: z.string(),
    }),
  ),
  /** The link stays null until the stream opens. */
  liveStream: z.object({ isOpen: z.boolean(), url: z.string().nullable() }),
  uploadsOpen: z.boolean(),
  invitationReleased: z.boolean(),
  asoEbi: z.object({ isOpen: z.boolean(), soldOut: z.array(id) }),
});

type Endpoint = {
  method: 'GET' | 'POST';
  path: `/api/${string}`;
  input: z.ZodType;
  output: z.ZodType;
};
const endpoint = <const Known extends Endpoint>(known: Known) => known;

/**
 * Every address the public site calls. GET input travels in the address and POST input as JSON,
 * except for photos. Outputs drop anything not listed, so an admin column can’t slip out.
 */
export const publicApi = {
  live: endpoint({ method: 'GET', path: '/api/live', input: z.object({}), output: live }),
  join: endpoint({
    method: 'POST',
    path: '/api/signups',
    input: joinSchema,
    output: z.object({ id, going }),
  }),
  order: endpoint({
    method: 'POST',
    path: '/api/aso-orders',
    input: orderSchema,
    output: z.object({ id, totalKobo: count }),
  }),
  wishes: endpoint({
    method: 'GET',
    path: '/api/wishes',
    input: z.object({ page }),
    output: z.object({ wishes: z.array(wish), hasMore: z.boolean() }),
  }),
  sendWish: endpoint({
    method: 'POST',
    path: '/api/wishes',
    input: wishSchema,
    output: review,
  }),
  songs: endpoint({
    method: 'GET',
    path: '/api/songs',
    input: z.object({}),
    output: z.object({ songs: z.array(song) }),
  }),
  suggestSong: endpoint({
    method: 'POST',
    path: '/api/songs',
    input: suggestSongSchema,
    output: review,
  }),
  voteSong: endpoint({
    method: 'POST',
    path: '/api/songs/votes',
    input: z.object({ id, device, turnstile }),
    output: z.object({ votes: count }),
  }),
  likely: endpoint({
    method: 'GET',
    path: '/api/likely',
    input: z.object({}),
    output: z.object({ votes: z.record(id, z.tuple([count, count])) }),
  }),
  voteLikely: endpoint({
    method: 'POST',
    path: '/api/likely/votes',
    /** 0 is Sayo, 1 is Kayode. */
    input: z.object({ id, choice: z.union([z.literal(0), z.literal(1)]), device, turnstile }),
    /** `choice` is the vote that counts: the first one, if this voter has voted before. */
    output: z.object({
      choice: z.union([z.literal(0), z.literal(1)]),
      votes: z.tuple([count, count]),
    }),
  }),
  predictions: endpoint({
    method: 'GET',
    path: '/api/predictions',
    input: z.object({}),
    /** Only predictions whose answer is revealed. */
    output: z.object({
      revealed: z.record(id, z.object({ answerIndex: count, votes: z.array(count) })),
    }),
  }),
  votePrediction: endpoint({
    method: 'POST',
    path: '/api/predictions/votes',
    input: z.object({ id, choice: z.number().int().min(0).max(3), device, turnstile }),
    /** The vote that counts, as in `voteLikely`. How others voted stays secret until the reveal. */
    output: z.object({ choice: count }),
  }),
  scores: endpoint({
    method: 'GET',
    path: '/api/scores',
    input: z.object({ game: z.enum(games) }),
    output: z.object({
      scores: z.array(z.object({ id, nickname: z.string(), value: count })).max(TOP_SCORES),
    }),
  }),
  sendScore: endpoint({
    method: 'POST',
    path: '/api/scores',
    input: scoreSchema,
    /**
     * The player’s best score, which can be an earlier one, and its place on the board. The place is
     * null when it isn’t in the top 10.
     */
    output: z.object({ id, place: z.number().int().min(1).max(TOP_SCORES).nullable() }),
  }),
  sendPhoto: endpoint({
    method: 'POST',
    path: '/api/photos',
    input: sendPhotoSchema,
    output: z.object({ id, left: count.max(PHOTOS_PER_DEVICE) }),
  }),
} as const;

export type PublicApi = typeof publicApi;
export type PublicCall = keyof PublicApi;
/** What a form holds before it is checked. */
export type PublicInput<Call extends PublicCall> = z.input<PublicApi[Call]['input']>;
/** What the server gets once it is checked. */
export type PublicData<Call extends PublicCall> = z.output<PublicApi[Call]['input']>;
export type PublicOutput<Call extends PublicCall> = z.output<PublicApi[Call]['output']>;

/** Why a call was refused, with its HTTP status and what to tell the guest. */
export const refusals = {
  invalid: { status: 400, message: 'Check the form and try again.' },
  robot: { status: 403, message: 'We couldn’t check that you’re a person. Please try again.' },
  gone: { status: 404, message: 'That isn’t on the site any more. Refresh the page.' },
  already: { status: 409, message: 'You’ve already voted on this one.' },
  soldOut: { status: 409, message: 'There aren’t enough left. Try a smaller number.' },
  started: {
    status: 409,
    message: 'We’ve already started on this order. Send us a message to change it.',
  },
  closed: { status: 409, message: 'This isn’t open right now.' },
  photoLimit: { status: 409, message: 'You’ve sent 30 photos, which is the most from one phone.' },
  albumFull: {
    status: 507,
    message: 'Our album is full. Please send this one to us on WhatsApp.',
  },
  tooMany: { status: 429, message: 'That was quick! Wait a minute, then try again.' },
  failed: { status: 500, message: 'That didn’t work. Please try again.' },
} as const;
export type Refusal = keyof typeof refusals;

/** `fields` has the message for each wrong field, by its name in the form. */
export const refusalSchema = z.object({
  error: z.enum(Object.keys(refusals) as [Refusal, ...Refusal[]]),
  fields: z.record(z.string(), z.string()).optional(),
});
export type RefusalBody = z.output<typeof refusalSchema>;

/** The first message for each field, ready for a refusal. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const { path, message } of error.issues) fields[path.join('.')] ??= message;
  return fields;
}
