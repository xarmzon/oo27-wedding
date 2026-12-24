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
import { staticHeaders } from './vite/static-headers.ts';

const headers = staticHeaders();

export default defineConfig({
  resolve: { tsconfigPaths: true },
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
        onSuccess: headers.onPrerendered,
      },
    }),
    react(),
    headers.plugin,
  ],
});
