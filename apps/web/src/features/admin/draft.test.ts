import { UPLOADING } from '@oo27/core/photos';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { changedFields, dropOldDrafts, readDraft, writeDraft } from './draft.ts';

const saved = { name: 'Tolu', qty: '2', note: '', photo: { key: '', alt: '' } };
const DAY = 86_400_000;

beforeEach(() => {
  const items = new Map<string, string>();
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      items.set(key, value);
      (this as Record<string, unknown>)[key] = value;
    },
    removeItem(key: string) {
      items.delete(key);
      delete (this as Record<string, unknown>)[key];
    },
  };
  vi.stubGlobal('localStorage', storage);
});

describe('changedFields', () => {
  it('has only what differs from the saved record', () => {
    expect(changedFields(saved, { ...saved, note: 'Call her' })).toEqual({ note: 'Call her' });
    expect(changedFields(saved, structuredClone(saved))).toEqual({});
  });

  it('leaves out a photo that is still uploading', () => {
    expect(changedFields(saved, { ...saved, photo: { key: UPLOADING, alt: '' } })).toEqual({});
  });
});

describe('drafts', () => {
  it('come back for their own record only', () => {
    writeDraft('guest:1', { note: 'Call her' });
    expect(readDraft('guest:1', saved)).toEqual({ note: 'Call her' });
    expect(readDraft('guest:2', saved)).toBeNull();
  });

  it('are gone once nothing differs, or someone saved the same', () => {
    writeDraft('guest:1', { note: 'Call her' });
    expect(readDraft('guest:1', { ...saved, note: 'Call her' })).toBeNull();
    writeDraft('guest:1', {});
    expect(readDraft('guest:1', saved)).toBeNull();
  });

  it('skip fields that the form no longer has, or has in another shape', () => {
    writeDraft('guest:1', { gone: 'x', qty: 3, name: 'Tola' });
    expect(readDraft('guest:1', saved)).toEqual({ name: 'Tola' });
  });

  it('leave the device after 30 days', () => {
    writeDraft('guest:1', { note: 'Old' }, 0);
    writeDraft('guest:2', { note: 'New' }, 20 * DAY);
    expect(readDraft('guest:1', saved, 31 * DAY)).toBeNull();
    dropOldDrafts(31 * DAY);
    expect(localStorage.getItem('oo27-draft:guest:1')).toBeNull();
    expect(readDraft('guest:2', saved, 31 * DAY)).toEqual({ note: 'New' });
  });
});
