import { z } from 'zod';
import { doerLabels, statusLabels } from './board.ts';
import { sampleData } from './danger.ts';
import { budgetLabel, categoryLabels, payerLabels, sideLabels } from './expenses.ts';
import { formatNaira } from './money.ts';
import { formatPhone } from './phone.ts';
import { changeAreas, settingNames } from './publish.ts';
import { formatDay, formatDayTime } from './time.ts';

export const ACTIVITY_PER_PAGE = 50;

/** Everything the audit log records, by the name of the section it belongs to. */
export const activityAreas = {
  signup: 'Guests',
  aso_order: 'Aso-ebi orders',
  wish: 'Wishes',
  song: 'Songs',
  score: 'Scores',
  banned_term: 'Banned words',
  expense: 'Expenses',
  budget: 'Budgets',
  calculation: 'Calculations',
  task: 'Board',
  note: 'Notes',
  all_data: 'All data',
  ...changeAreas,
} as const;
export type ActivityArea = keyof typeof activityAreas;

const areas = Object.keys(activityAreas) as ActivityArea[];

/** Two kinds of travel row share one name, so choosing it has to find both. */
export const sameArea = (area: ActivityArea) =>
  areas.filter((other) => activityAreas[other] === activityAreas[area]);

export const areaOptions = areas
  .filter((area) => sameArea(area)[0] === area)
  .map((value) => ({ value, label: activityAreas[value] }));

export const activitySearchSchema = z.object({
  area: z.enum(areas).optional().catch(undefined),
  actor: z.string().max(200).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
export type ActivitySearch = z.output<typeof activitySearchSchema>;

export const actionLabels: Record<string, string> = {
  create: 'Added',
  update: 'Edited',
  delete: 'Deleted',
  restore: 'Brought back',
  hide: 'Hidden',
  show: 'Shown',
  reorder: 'Changed',
  reveal: 'Answer revealed',
  status: 'Status changed',
  payment: 'Payment recorded',
  payment_update: 'Payment edited',
  payment_delete: 'Payment deleted',
  payment_restore: 'Payment brought back',
  merge: 'Merged',
  reset_votes: 'Votes reset',
  export: 'Downloaded',
  purge: 'Deleted for good',
  anonymise: 'Phone numbers and notes deleted',
};

type Fields = Record<string, unknown>;
type Format = (value: unknown, all: Fields) => string;

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const word: Format = (value) => {
  const known = String(value);
  return known.charAt(0).toUpperCase() + known.slice(1);
};
const money: Format = (value) => formatNaira(Number(value));
const option: Format = (value, { options }) =>
  (Array.isArray(options) && options[Number(value)]) || `Answer ${Number(value) + 1}`;
const statusWords: Record<string, string> = { pending: 'Waiting', ...statusLabels };
const status: Format = (value, all) => statusWords[String(value)] ?? word(value, all);
const oneOf =
  (labels: Record<string, string>): Format =>
  (value) =>
    labels[String(value)] ?? String(value);
const calculationLines: Format = (value) =>
  (Array.isArray(value) ? value : [])
    .map(({ name, qty, unitPriceKobo, perGuest }) =>
      [`${name}: ${qty} × ${formatNaira(unitPriceKobo)}`, perGuest && 'for each guest']
        .filter(Boolean)
        .join(' '),
    )
    .join('\n');
const checklist: Format = (value) =>
  (Array.isArray(value) ? value : [])
    .map(({ text, done }) => (done ? `${text} (done)` : text))
    .join('\n');
const checked: Format = (value) => (value === 'pre' ? 'Yes' : 'No');

const plain: Format = (value) => {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.join('\n');
  const known = String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(known)) return formatDayTime(known);
  return /^\d{4}-\d{2}-\d{2}$/.test(known) ? formatDay(known) : known;
};

/** The words the forms use. A column that isn’t here, such as an ID, is not shown. */
const fields: Record<string, [label: string, format?: Format]> = {
  name: ['Name'],
  term: ['Word'],
  phoneE164: ['Phone', (value) => formatPhone(String(value))],
  partySize: ['People'],
  fromCity: ['Coming from'],
  whatsappOptIn: ['WhatsApp updates'],
  packageName: ['Package'],
  qty: ['Quantity'],
  unitPriceKobo: ['Price', money],
  totalKobo: ['Total', money],
  amountPaidKobo: ['Paid so far', money],
  amountKobo: ['Amount', money],
  reference: ['Reference'],
  date: ['Date paid'],
  status: ['Status', status],
  adminNote: ['Note'],
  side: ['Whose it is', oneOf(sideLabels)],
  category: ['Category', oneOf(categoryLabels)],
  vendor: ['Vendor'],
  dueOn: ['Due'],
  bought: ['Bought'],
  note: ['Note'],
  paidOn: ['Date paid'],
  paidBy: ['Paid by', oneOf(payerLabels)],
  budgetKobo: ['Budget', money],
  estimateKobo: ['Estimate', money],
  lines: ['Items', calculationLines],
  guests: ['Guests'],
  adjustBps: [
    'Extra or discount',
    (value) => `${Math.abs(Number(value)) / 100}% ${Number(value) < 0 ? 'discount' : 'extra'}`,
  ],
  card: ['Card'],
  details: ['Details'],
  doer: ['Who does it', oneOf(doerLabels)],
  doerName: ['Their name'],
  priority: ['Priority', word],
  waitingFor: ['Waiting for'],
  checklist: ['Checklist', checklist],
  pinned: ['Pinned'],
  eyebrow: ['When or where'],
  title: ['Title'],
  artist: ['Artist'],
  text: ['Text'],
  caption: ['Caption'],
  role: ['Role'],
  line: ['A line about them'],
  question: ['Question'],
  answer: ['Answer'],
  options: ['Answers'],
  correctIndex: ['Right answer', option],
  answerIndex: ['Right answer', option],
  revealed: ['Answer revealed'],
  feedback: ['After they answer'],
  label: ['Tab name'],
  tip: ['Tip'],
  icon: ['Icon'],
  meta: ['Short detail'],
  cityKey: ['For guests from'],
  hexes: ['Colours'],
  description: ['Description'],
  priceKobo: ['Price', money],
  swatches: ['Colours'],
  yardsPerUnit: ['Yards for each unit'],
  stockLimit: ['Most you can sell'],
  unlockAt: ['Opens'],
  imageKey: ['Photo', () => 'A photo'],
  ogImageKey: ['Link picture', () => 'A picture'],
  imageAlt: ['Photo description'],
  ogImageAlt: ['Picture description'],
  bankName: ['Bank'],
  accountNumber: ['Account number'],
  accountName: ['Account name'],
  maxParty: ['Most people per sign-up'],
  fromOptions: ['Where guests come from'],
  perGame: ['Questions per game'],
  wishes: ['Check wishes before they show', checked],
  songs: ['Check songs before they show', checked],
  visible: ['On the site'],
  active: ['On the site'],
};

/** `before` is missing for something new, and `after` for something deleted. Empty text is empty. */
export type Detail = { label: string; before?: string; after?: string };

const show = (value: unknown, format: Format, all: Fields) =>
  value === null || value === undefined || value === '' ? '' : format(value, all);

const isSame = (a: unknown, b: unknown) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');

function compare(before: Fields | null, after: Fields | null): Detail[] {
  return Object.keys(after ?? before ?? {}).flatMap((key) => {
    const [label, format = plain] = fields[key] ?? [];
    if (!label || (before && after && isSame(before[key], after[key]))) return [];
    const was = before && show(before[key], format, before);
    const is = after && show(after[key], format, { ...before, ...after });
    if (!was && !is) return [];
    return {
      label,
      ...(was !== null && { before: was }),
      // Two photos would both read “A photo”.
      ...(is !== null && { after: is && is === was ? is.replace(/^A /, 'A new ') : is }),
    };
  });
}

type Entry = {
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
};
type NameOf = (id: string) => string | undefined;

const nameFields = ['name', 'title', 'question', 'caption', 'term', 'label', 'text'];

/** What the row itself says it is about, for things that are gone for good. */
function nameIn(value: unknown): string | undefined {
  if (!isFields(value)) return undefined;
  const field = nameFields.find((key) => value[key]);
  return field && String(value[field]);
}

const allDataNames: Record<string, string> = {
  export: 'All data',
  purge: 'Sample data',
  anonymise: 'Guests’ details',
};

export function entryName({ action, entity, entityId, before, after }: Entry, nameOf: NameOf) {
  if (action === 'reorder') return 'The order';
  if (entity === 'all_data') return allDataNames[action] ?? 'All data';
  if (entity === 'budget') return budgetLabel(entityId ?? '');
  if (entity === 'setting') return settingNames[entityId ?? ''] ?? 'A setting';
  const name = (entityId && nameOf(entityId)) || nameIn(after) || nameIn(before);
  if (entity === 'puzzle_image') return name ? `Photo ${name}` : 'A photo';
  return name || 'Something since removed';
}

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export function entryDetails(entry: Entry, nameOf: NameOf): Detail[] {
  const { action, entity, before, after } = entry;
  if (action === 'reorder') {
    const names = (ids: unknown) =>
      listOf(ids).map((id, i) => `${i + 1}. ${nameOf(String(id)) ?? 'Since removed'}`);
    return [{ label: 'Order', before: names(before).join('\n'), after: names(after).join('\n') }];
  }
  if (action === 'merge') {
    const merged = listOf(before).map((item) => nameIn(item) ?? '');
    return [{ label: 'Merged', before: merged.join('\n'), after: entryName(entry, nameOf) }];
  }
  if (action === 'reset_votes') {
    const [sayo, kayode] = listOf(before);
    return [
      { label: 'Votes for Sayo', before: String(sayo ?? 0), after: '0' },
      { label: 'Votes for Kayode', before: String(kayode ?? 0), after: '0' },
    ];
  }
  if (action === 'purge') {
    const removed = isFields(after) ? after : {};
    return Object.entries(sampleData).flatMap(([key, [, many]]) =>
      removed[key] ? { label: word(many, {}), before: String(removed[key]), after: '0' } : [],
    );
  }
  if (action === 'payment') return compare(null, isFields(after) ? after : null);
  if (entity === 'setting' && !isFields(before) && !isFields(after)) {
    if (isSame(before, after)) return [];
    const text = (value: unknown) => show(value, plain, {});
    return [{ label: entryName(entry, nameOf), before: text(before), after: text(after) }];
  }
  return compare(isFields(before) ? before : null, isFields(after) ? after : null);
}
