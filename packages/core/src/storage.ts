/** The storage budget from docs/STORAGE.md. R2 bills past 10 GB, so these are hard limits. */
const MB = 1_000_000;
const GB = 1_000 * MB;

export const storageShares = ['couple', 'guest'] as const;
export type StorageShare = (typeof storageShares)[number];

export const FREE_TIER_BYTES = 10 * GB;

export const storageLimits = {
  production: { couple: 1 * GB, guest: 7 * GB },
  preview: { couple: 0.25 * GB, guest: 0.25 * GB },
} as const satisfies Record<string, Record<StorageShare, number>>;

/** The largest file the server accepts, after the browser has shrunk it. */
export const maxFileBytes = {
  couple: 2 * MB,
  guest: 1.5 * MB,
} as const satisfies Record<StorageShare, number>;
