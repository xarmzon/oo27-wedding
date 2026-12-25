import { useEffect } from 'react';

const moves = ['pointerdown', 'keydown', 'scroll'];

/** Saves the page for offline from the guest's first move, so it never slows the page down as it opens. */
export function useOffline() {
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const stop = new AbortController();
    const start = () => {
      stop.abort();
      import('./save-offline.ts').then(({ saveOffline }) => saveOffline()).catch(() => {});
    };
    for (const move of moves) addEventListener(move, start, { signal: stop.signal, passive: true });
    return () => stop.abort();
  }, []);
}
