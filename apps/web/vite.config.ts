import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { imagetools } from 'vite-imagetools';
import { compressPreview } from './vite/compress-preview.ts';
import { imageLimit } from './vite/image-limit.ts';
import { isPrerendered } from './vite/prerender.ts';
import { siteContent } from './vite/site-content.ts';
import { staticFiles } from './vite/static-files.ts';

const files = staticFiles();

export default defineConfig({
  resolve: { tsconfigPaths: true },
  build: {
    modulePreload: {
      // The entry would list the files of every admin page, and guests download the entry. The
      // page they open is preloaded from its HTML instead.
      resolveDependencies: (_, files, { hostId }) =>
        hostId.startsWith('assets/index-') ? [] : files,
    },
  },
  plugins: [
    compressPreview(),
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    siteContent(),
    imagetools(),
    imageLimit(),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: true,
        // As invite.html, Cloudflare serves it at /invite. As invite/index.html, it redirects to /invite/.
        autoSubfolderIndex: false,
        failOnError: true,
        filter: ({ path }) => isPrerendered(path),
        onSuccess: files.onPrerendered,
      },
    }),
    react(),
    files.plugin,
  ],
});
