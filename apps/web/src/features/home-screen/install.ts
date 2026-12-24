import { useSyncExternalStore } from 'react';

type InstallEvent = Event & {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
type State = { event: InstallEvent | null; isAdded: boolean };

const start: State = { event: null, isAdded: false };
let state = start;
const listeners = new Set<() => void>();

function change(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

// The browser sends this once, maybe before React is ready, so nothing may wait for a component.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    change({ event: event as InstallEvent });
  });
  window.addEventListener('appinstalled', () => change({ event: null, isAdded: true }));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** `install` is there only when the browser can add the site by itself. */
export function useInstall() {
  const { event, isAdded } = useSyncExternalStore(
    subscribe,
    () => state,
    () => start,
  );
  const install =
    event &&
    (async () => {
      // Each event works once. After a no, the steps take its place.
      change({ event: null });
      const { outcome } = await event.prompt();
      if (outcome === 'accepted') change({ isAdded: true });
    });
  return { install, isAdded };
}
