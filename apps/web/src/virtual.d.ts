declare module '*&as=picture' {
  import type { PictureSource } from './features/site/picture.tsx';

  /** Made from the original by vite-imagetools while building. */
  const picture: PictureSource;

  // biome-ignore lint/style/noDefaultExport: vite-imagetools exports it this way
  export default picture;
}

declare module '*&quality=70' {
  const url: string;
  // biome-ignore lint/style/noDefaultExport: vite-imagetools exports it this way
  export default url;
}

declare module 'virtual:site-content' {
  import type { Snapshot } from './server/services/snapshot.ts';

  /** Written into the build by vite/site-content.ts. Null on the dev server. */
  export const built: Snapshot | null;
}
