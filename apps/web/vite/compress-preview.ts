import compression from 'compression';
import type { Connect, Plugin } from 'vite';

/** Cloudflare compresses the live site. Lighthouse should measure what guests get. */
export const compressPreview = (): Plugin => ({
  name: 'oo27:compress-preview',
  enforce: 'pre',
  configurePreviewServer({ middlewares }) {
    middlewares.use(compression() as Connect.NextHandleFunction);
  },
});
