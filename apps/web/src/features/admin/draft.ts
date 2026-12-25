import { UPLOADING } from '@oo27/core/photos';

const PREFIX = 'oo27-draft:';
const DAYS_KEPT = 30;

export type Fields = Record<string, unknown>;
type Draft = { savedAt: number; fields: Fields };

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Only these are kept, so a draft never brings back an old value of a field nobody touched. */
export const changedFields = (saved: Fields, now: Fields): Fields =>
  Object.fromEntries(
    Object.entries(now).filter(
      ([name, value]) =>
        !isSame(value, saved[name]) && (value as { key?: string } | null)?.key !== UPLOADING,
    ),
  );

export function readDraft(name: string, saved: Fields, now = Date.now()): Fields | null {
  try {
    const { savedAt, fields } = JSON.parse(localStorage.getItem(PREFIX + name) ?? '') as Draft;
    if (now - savedAt > DAYS_KEPT * 86_400_000) return null;
    const known = Object.entries(fields).filter(
      ([field, value]) => field in saved && typeof value === typeof saved[field],
    );
    const changed = changedFields(saved, Object.fromEntries(known));
    return Object.keys(changed).length > 0 ? changed : null;
  } catch {
    return null;
  }
}

export function writeDraft(name: string, fields: Fields, now = Date.now()) {
  try {
    if (Object.keys(fields).length === 0) localStorage.removeItem(PREFIX + name);
    else localStorage.setItem(PREFIX + name, JSON.stringify({ savedAt: now, fields }));
  } catch {
    // A full or blocked storage must never stop someone from typing.
  }
}

/** Drafts can hold names and phone numbers, so they don't stay on a device for ever. */
export function dropOldDrafts(now = Date.now()) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(PREFIX)) continue;
      const { savedAt } = JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<Draft>;
      if (!savedAt || now - savedAt > DAYS_KEPT * 86_400_000) localStorage.removeItem(key);
    }
  } catch {}
}
