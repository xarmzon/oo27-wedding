import { formatShortDay } from '@oo27/core/time';
import type { Snapshot } from './snapshot.ts';

/** A locked memory gives away only when it opens. */
export const publicVault = (memories: Snapshot['memories'], now = new Date()) =>
  memories.map(({ n, title, text, imageKey, imageAlt, unlockAt }) => ({
    n,
    unlockAt,
    opens: formatShortDay(unlockAt),
    memory: Date.parse(unlockAt) <= now.getTime() ? { n, title, text, imageKey, imageAlt } : null,
  }));
