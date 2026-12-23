import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { isPrerendered } from './vite/prerender.ts';
import { siteContent } from './vite/site-content.ts';
import { staticHeaders } from './vite/static-headers.ts';

const headers = staticHeaders();

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    siteContent(),
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: true,
        failOnError: true,
        filter: ({ path }) => isPrerendered(path),
        onSuccess: headers.onPrerendered,
      },
    }),
    react(),
    headers.plugin,
  ],
});
