import { Ellipsis, EllipsisVertical, Share } from 'lucide-react';
import { type ReactNode, useSyncExternalStore } from 'react';
import { useInstall } from './install.ts';
import { isInsideApp, type Phone, phoneFrom } from './phone.ts';

const never = () => () => {};
const button =
  'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-plum px-6 font-semibold text-ivory outline-none hover:bg-plum/90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2';

/** Hidden once the site runs from the home screen. */
export function HomeScreen() {
  return (
    <section
      id="home-screen"
      className="bg-blush px-5.5 py-13 md:py-24 [@media(display-mode:standalone)]:hidden"
    >
      <div className="mx-auto max-w-lg rounded-3xl bg-card p-6 text-center shadow-card md:p-8">
        <img
          src="/apple-touch-icon.png"
          alt=""
          width={180}
          height={180}
          loading="lazy"
          className="mx-auto size-18 rounded-[18px] shadow-lg shadow-plum/20"
        />
        <p className="mt-4 font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
          Keep us close
        </p>
        <h2 className="mt-1.5 text-balance font-bold text-[1.625rem] leading-tight tracking-[-0.03em] md:text-3xl">
          Add us to your home screen
        </h2>
        <p className="mt-2 mb-5 text-pretty text-[15px] text-muted-foreground leading-normal">
          It opens like an app, with the countdown and every new memory one tap away.
        </p>
        <AddToHome />
      </div>
    </section>
  );
}

/** One tap where the browser can add the site by itself. Everywhere else, the steps. */
export function AddToHome() {
  const { install, isAdded } = useInstall();
  if (isAdded) {
    return (
      <p role="status" className="font-semibold text-plum">
        Added! Look for our rings on your home screen.
      </p>
    );
  }
  if (install) {
    return (
      <button type="button" onClick={install} className={button}>
        Add to home screen
      </button>
    );
  }
  return (
    <details className="group">
      <summary className={`${button} list-none [&::-webkit-details-marker]:hidden`}>
        <span className="group-open:hidden">Show me how</span>
        <span className="hidden group-open:inline">Hide the steps</span>
      </summary>
      <Steps />
    </details>
  );
}

function Steps() {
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
