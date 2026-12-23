import { useSyncExternalStore } from 'react';
import { isKnownAdmin } from './remember-admin.ts';

const subscribe = () => () => {};

/** Guests never see this: it needs a browser that has opened the admin. */
export function AdminLink() {
  const show = useSyncExternalStore(subscribe, isKnownAdmin, () => false);
  if (!show) return null;
  // Cloudflare asks for the sign-in on a full page load.
  return (
    <a
      href="/admin"
      className="fixed right-4 bottom-4 z-50 inline-flex min-h-11 items-center rounded-full border border-onion bg-ivory px-5 font-medium text-plum text-sm shadow-lg"
    >
      View admin
    </a>
  );
}
