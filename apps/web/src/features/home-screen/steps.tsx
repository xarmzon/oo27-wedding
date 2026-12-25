import { Ellipsis, EllipsisVertical, Share } from 'lucide-react';
import { type ReactNode, useSyncExternalStore } from 'react';
import { isInsideApp, type Phone, phoneFrom } from './phone.ts';

const never = () => () => {};

export function Steps() {
  // The page is built once for every phone, so it starts with both and keeps the one that fits.
  const phone = useSyncExternalStore<Phone>(
    never,
    () => phoneFrom(navigator.userAgent, navigator.maxTouchPoints),
    () => null,
  );
  const insideApp = useSyncExternalStore(
    never,
    () => isInsideApp(navigator.userAgent),
    () => false,
  );
  return (
    <div className="mt-5 grid gap-5 text-left">
      {insideApp && (
        <p className="rounded-2xl bg-blush px-4 py-3 text-plum text-sm">
          First open this page in {phone === 'iphone' ? 'Safari' : 'Chrome'}. The browser inside
          another app can’t do this.
        </p>
      )}
      {phone !== 'android' && (
        <Guide title={phone ? null : 'On an iPhone or iPad'}>
          <Step>
            Tap <Key icon={<Share aria-hidden="true" />}>Share</Key>. If you don’t see it, tap{' '}
            <Key icon={<Ellipsis aria-hidden="true" />}>More</Key> first.
          </Step>
          <Step>
            Choose <strong>Add to Home Screen</strong>. You may need to scroll down or tap{' '}
            <strong>View More</strong>.
          </Step>
          <Step>
            Tap <strong>Add</strong>.
          </Step>
        </Guide>
      )}
      {phone !== 'iphone' && (
        <Guide title={phone ? null : 'On an Android phone'}>
          <Step>
            Tap <Key icon={<EllipsisVertical aria-hidden="true" />}>Menu</Key> in the corner of your
            browser.
          </Step>
          <Step>
            Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.
          </Step>
          <Step>
            Tap <strong>Add</strong> or <strong>Install</strong>.
          </Step>
        </Guide>
      )}
    </div>
  );
}

const Guide = ({ title, children }: { title: string | null; children: ReactNode }) => (
  <div>
    {title && <h3 className="mb-2.5 font-bold text-plum">{title}</h3>}
    <ol className="grid gap-3 [counter-reset:step]">{children}</ol>
  </div>
);

const Step = ({ children }: { children: ReactNode }) => (
  <li className="flex gap-3 text-[15px] leading-relaxed [counter-increment:step] before:grid before:size-7 before:flex-none before:place-items-center before:rounded-full before:bg-onion-50 before:font-bold before:text-plum before:text-sm before:content-[counter(step)]">
    <p>{children}</p>
  </li>
);

/** A button in the browser, with the icon people look for. */
const Key = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <strong className="whitespace-nowrap [&>svg]:mr-1 [&>svg]:inline [&>svg]:size-4.5 [&>svg]:align-[-0.2em]">
    {icon}
    {children}
  </strong>
);
