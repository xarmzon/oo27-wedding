import { photoUrl } from '@oo27/core/photo-url';
import type { SettingsForms, SettingsGroup } from '@oo27/core/settings';
import { formatDay } from '@oo27/core/time';
import { Button, buttonVariants } from '@oo27/ui/components/button';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRightIcon, PencilIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { EditDrawer } from '../content/edit-drawer.tsx';
import { DangerZone } from './danger-zone.tsx';
import {
  AsoEbiForm,
  GiftsForm,
  OnTheDayForm,
  SecretForm,
  SharingForm,
  SignupsForm,
  WeddingForm,
} from './forms.tsx';
import { settingsOptions } from './queries.ts';

const editors = {
  wedding: WeddingForm,
  onTheDay: OnTheDayForm,
  gifts: GiftsForm,
  signups: SignupsForm,
  asoEbi: AsoEbiForm,
  sharing: SharingForm,
  secret: SecretForm,
};

type Group = { group: SettingsGroup; title: string; rows: [label: string, value: ReactNode][] };

const notSet = <span className="text-muted-foreground">Not set</span>;
const at = (day: string, time: string) => (day ? `${formatDay(day)}, ${time}` : notSet);
const onSite = (shown: boolean) => (shown ? 'On the site' : 'Hidden');

const groupsFor = (forms: SettingsForms): Group[] => {
  const { wedding, onTheDay, gifts, signups, asoEbi, sharing, secret } = forms;
  return [
    {
      group: 'wedding',
      title: 'Wedding',
      rows: [
        ['Date', at(wedding.day, wedding.time)],
        ['City', wedding.city || notSet],
        ['Venue', wedding.venue ? `${wedding.venue} (${onSite(wedding.venueVisible)})` : notSet],
        ['Invitation', wedding.invitationReleased ? 'Guests can open it' : 'Not out yet'],
      ],
    },
    {
      group: 'onTheDay',
      title: 'On the day',
      rows: [
        ['Live stream', onTheDay.streamUrl || notSet],
        ['Stream shows from', at(onTheDay.streamDay, onTheDay.streamTime)],
        ['Guest photos from', at(onTheDay.uploadsDay, onTheDay.uploadsTime)],
      ],
    },
    {
      group: 'gifts',
      title: 'Gifts and bank account',
      rows: [
        ['Bank', gifts.bankName || notSet],
        ['Account number', gifts.accountNumber || notSet],
        ['Account name', gifts.accountName || notSet],
        ['Gifts section', onSite(gifts.visible)],
      ],
    },
    {
      group: 'signups',
      title: 'Sign-ups',
      rows: [
        ['Most people per sign-up', signups.maxParty || notSet],
        ['Extra people to count', signups.goingCountOffset],
        ['Where guests come from', signups.fromOptions.join(', ') || notSet],
      ],
    },
    {
      group: 'asoEbi',
      title: 'Aso-ebi',
      rows: [
        ['Last day to order', asoEbi.day ? formatDay(asoEbi.day) : notSet],
        ['Payment message', <Clipped key="message">{asoEbi.message}</Clipped>],
      ],
    },
    {
      group: 'sharing',
      title: 'Sharing and search',
      rows: [
        ['Page title', sharing.title],
        ['Description', sharing.description],
        [
          'Link picture',
          sharing.photo.key ? (
            <img
              key="photo"
              src={photoUrl(sharing.photo.key)}
              alt={sharing.photo.alt}
              className="aspect-[1200/630] w-40 rounded-lg bg-secondary object-cover"
            />
          ) : (
            notSet
          ),
        ],
        ['Share message', <Clipped key="share">{sharing.shareText}</Clipped>],
      ],
    },
    {
      group: 'secret',
      title: 'Secret message',
      rows: [
        ['Message', secret.message ? <Clipped key="secret">{secret.message}</Clipped> : notSet],
      ],
    },
  ];
};

const Clipped = ({ children }: { children: ReactNode }) => (
  <span className="line-clamp-2">{children}</span>
);

export function SettingsPage() {
  const { data } = useQuery(settingsOptions());
  const [editing, setEditing] = useState<SettingsGroup | null>(null);
  if (!data) return <Skeleton className="h-96 max-w-3xl rounded-2xl" />;
  const { forms, admins, you } = data;
  const Editor = editing && editors[editing];
  const close = () => setEditing(null);

  return (
    <div className="grid max-w-3xl gap-4">
      <p className="text-muted-foreground">Changes reach the site after you publish.</p>
      {groupsFor(forms).map(({ group, title, rows }) => (
        <section key={group} className="grid gap-3 rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold">{title}</h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${title}`}
              onClick={() => setEditing(group)}
            >
              <PencilIcon />
            </Button>
          </div>
          <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[11rem_1fr]">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-0.5 sm:contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <section className="flex items-center gap-4 rounded-2xl border bg-card p-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Approval and banned words</h2>
          <p className="text-muted-foreground text-sm">These are with the wishes and songs.</p>
        </div>
        <Link
          to="/admin/moderation"
          search={{ tab: 'rules' }}
          className={buttonVariants({ variant: 'outline' })}
        >
          Open rules
          <ChevronRightIcon />
        </Link>
      </section>
      <section className="grid gap-3 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Admins</h2>
        <ul className="grid gap-1 text-sm">
          {admins.map((email) => (
            <li key={email} className="break-all">
              {email}
              {email === you && <span className="text-muted-foreground"> (you)</span>}
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-sm">
          To add or remove someone, change both the Access policy and the ADMIN_EMAILS secret in
          Cloudflare.
        </p>
      </section>
      <DangerZone />
      <EditDrawer open={editing !== null} close={close}>
        {Editor && <Editor forms={forms} close={close} />}
      </EditDrawer>
    </div>
  );
}
