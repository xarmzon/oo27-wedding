import { fillPaymentMessage } from '@oo27/core/aso-ebi';
import { photoUrl } from '@oo27/core/photo-url';
import { type Photo, UPLOADING } from '@oo27/core/photos';
import type { SettingsForms } from '@oo27/core/settings';
import { formatDay } from '@oo27/core/time';
import { ImageIcon } from 'lucide-react';
import type { ReactNode } from 'react';

const Preview = ({ label, children }: { label: string; children: ReactNode }) => (
  <section aria-label={label} className="grid gap-2">
    <h3 className="font-medium text-sm">{label}</h3>
    {children}
  </section>
);

const Bubble = ({ children }: { children: ReactNode }) => (
  <p className="whitespace-pre-line break-words rounded-xl rounded-tl-none bg-secondary p-3 text-sm">
    {children}
  </p>
);

export const bankLine = ({ bankName, accountNumber, accountName }: SettingsForms['gifts']) =>
  [bankName, accountNumber, accountName].filter(Boolean).join(', ');

type MessageProps = SettingsForms['asoEbi'] & { bank: string };

export const MessagePreview = ({ message, day, bank }: MessageProps) => (
  <Preview label="What Ada would get">
    <Bubble>
      {fillPaymentMessage(message, {
        name: 'Ada',
        package: 'Full lace',
        qty: 2,
        totalKobo: 9_000_000,
        amountPaidKobo: 3_000_000,
        deadline: day ? formatDay(day) : '…',
        bank: bank || '…',
      })}
    </Bubble>
  </Preview>
);

type CardProps = { title: string; description: string; photo: Photo; shareText: string };

export function SharePreview({ title, description, photo, shareText }: CardProps) {
  const { host, origin } = window.location;
  const hasPhoto = photo.key && photo.key !== UPLOADING;
  return (
    <Preview label="How it looks in WhatsApp">
      <div className="grid gap-2 rounded-xl rounded-tl-none bg-secondary p-1.5">
        <div className="overflow-hidden rounded-lg bg-card">
          {hasPhoto ? (
            <img
              src={photoUrl(photo.key)}
              alt=""
              className="aspect-[1200/630] w-full object-cover"
            />
          ) : (
            <div className="grid aspect-[1200/630] place-content-center justify-items-center gap-1 text-muted-foreground text-sm">
              <ImageIcon aria-hidden className="size-6" />
              No picture yet
            </div>
          )}
          <div className="grid gap-0.5 p-3 text-sm">
            <p className="line-clamp-2 break-words font-semibold">{title}</p>
            <p className="line-clamp-2 break-words text-muted-foreground">{description}</p>
            <p className="text-muted-foreground text-xs">{host}</p>
          </div>
        </div>
        <p className="whitespace-pre-line break-words px-1.5 pb-1 text-sm">
          {shareText.replaceAll('{url}', origin)}
        </p>
      </div>
    </Preview>
  );
}
