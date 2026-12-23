import { formatNaira } from '@oo27/core/money';
import { daysUntil, formatDay } from '@oo27/core/time';
import { Link, type LinkProps } from '@tanstack/react-router';
import type { Dashboard } from './queries.ts';

const plural = (total: number, one: string, many = `${one}s`) =>
  `${total.toLocaleString('en-GB')} ${total === 1 ? one : many}`;

function untilTheDay(weddingAt: string | null) {
  if (!weddingAt) return { value: '–', note: 'Set the date in Settings' };
  const days = daysUntil(weddingAt);
  if (days === 0) return { value: 'Today', note: 'It’s your wedding day!' };
  if (days < 0) return { value: 'Married', note: `Since ${formatDay(weddingAt)}` };
  return { value: String(days), note: formatDay(weddingAt) };
}

export function Figures({ data }: { data: Dashboard }) {
  const { review, aso } = data;
  const waiting = review.wishes + review.songs + review.uploads;
  const parts = [
    review.wishes && plural(review.wishes, 'wish', 'wishes'),
    review.songs && plural(review.songs, 'song'),
    review.uploads && plural(review.uploads, 'photo'),
  ].filter(Boolean);
  const day = untilTheDay(data.weddingAt);

  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Figure
        label="People coming"
        value={data.coming.toLocaleString('en-GB')}
        note={`From ${plural(data.signups, 'sign-up')}`}
        link={{ to: '/admin/guests' }}
      />
      <Figure
        label="Needs review"
        value={waiting}
        note={parts.join(', ') || 'All caught up'}
        link={{
          to: '/admin/moderation',
          search: { tab: review.wishes === 0 && review.songs > 0 ? 'songs' : 'wishes' },
        }}
        isUrgent={waiting > 0}
      />
      <Figure
        label="Aso-ebi received"
        value={formatNaira(aso.paidKobo)}
        note={`Of ${formatNaira(aso.reservedKobo)}, ${plural(aso.units, 'unit')} in ${plural(aso.orders, 'order')}`}
        link={{ to: '/admin/aso-ebi', search: { tab: 'summary' } }}
      />
      <Figure
        label="On WhatsApp"
        value={data.whatsapp}
        note="Said yes to updates"
        link={{ to: '/admin/guests', search: { whatsapp: 'yes' } }}
      />
      <Figure
        label="Game plays"
        value={data.plays}
        note="Scores sent in"
        link={{ to: '/admin/moderation', search: { tab: 'leaderboard' } }}
      />
      <Figure label="Days to go" {...day} link={{ to: '/admin/settings' }} />
    </ul>
  );
}

type Props = {
  label: string;
  value: string | number;
  note: string;
  link: LinkProps;
  isUrgent?: boolean;
};

function Figure({ label, value, note, link, isUrgent }: Props) {
  return (
    <li className="min-w-0">
      <Link
        {...link}
        className={`grid h-full content-start gap-1 rounded-2xl border p-3 outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:p-4 ${isUrgent ? 'border-primary bg-secondary' : 'bg-card'}`}
      >
        <span className="text-muted-foreground text-sm">{label}</span>
        <span className="break-words font-bold text-xl md:text-2xl">{value}</span>
        <span className="text-muted-foreground text-sm">{note}</span>
      </Link>
    </li>
  );
}
