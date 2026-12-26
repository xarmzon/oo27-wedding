import { useSyncExternalStore } from 'react';

/** A family can share a phone. This only keeps the list short. */
const MOST = 12;

type Item = { id: string };

/** What this browser remembers having sent, the latest first. */
export function keptList<Kept extends Item>(
  key: string,
  isKept: (value: Partial<Kept>) => boolean,
  most = MOST,
) {
  const none: Kept[] = [];
  let items: Kept[] | undefined;
  const listeners = new Set<() => void>();

  function read(): Kept[] {
    if (items) return items;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      items = Array.isArray(saved)
        ? saved.filter((value) => typeof value?.id === 'string' && isKept(value))
        : none;
    } catch {
      items = none;
    }
    return items;
  }

  function keep(item: Kept, replaces?: string) {
    const others = read().filter(({ id }) => id !== item.id && id !== replaces);
    items = [item, ...others].slice(0, most);
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Without storage the form is still sent. It just can't be changed after a refresh.
    }
    for (const listener of listeners) listener();
  }

  function listen(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  /** Empty in the built page, which is the same for every guest. */
  const useAll = () => useSyncExternalStore(listen, read, () => none);
  return { keep, useAll };
}
