declare module 'virtual:site-content' {
  import type { Snapshot } from './server/services/snapshot.ts';

  /** Written into the build by vite/site-content.ts. Null on the dev server. */
  export const built: Snapshot | null;
}
