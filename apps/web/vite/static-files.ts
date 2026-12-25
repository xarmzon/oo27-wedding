import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { siteUrl } from '@oo27/core/site';
import type { Plugin, Rolldown } from 'vite';
import { baseHeaders, contentSecurityPolicy } from '../src/server/security-headers.ts';

/** CSP hash sources for every inline script in a page. */
export function inlineScriptHashes(html: string): string[] {
  const hashes = new Set<string>();
  for (const [, attributes = '', body = ''] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (/\ssrc\s*=/i.test(attributes)) continue;
    hashes.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`);
  }
  return [...hashes];
}

function rule(path: string, headers: Record<string, string>): string {
  return [path, ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)].join(
    '\n',
  );
}

/** The `_headers` file for static assets, with a policy per prerendered page. */
export function headersFile(pages: ReadonlyMap<string, string>): string {
  return `${[
    rule('/*', baseHeaders),
    rule('/assets/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
    ...[...pages].map(([path, html]) =>
      rule(path, { 'Content-Security-Policy': contentSecurityPolicy(inlineScriptHashes(html)) }),
    ),
  ].join('\n\n')}\n`;
}

/** Lists the prerendered pages. Start's own sitemap also lists the admin. */
export const sitemap = (paths: Iterable<string>, day: string): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...paths].map(
      (path) => `  <url><loc>${siteUrl}${path}</loc><lastmod>${day}</lastmod></url>`,
    ),
    '</urlset>\n',
  ].join('\n');

type Bundle = Record<string, Rolldown.OutputChunk | Rolldown.OutputAsset>;

/** What the public pages need to work offline: their code, also what loads later, their styles and fonts. */
export function offlineFiles(bundle: Bundle): string[] {
  const files = new Set<string>();
  const add = (name: string) => {
    const file = bundle[name];
    if (file?.type !== 'chunk' || files.has(name)) return;
    files.add(name);
    for (const other of file.imports) add(other);
    // The entry can also load every page of the admin.
    if (!file.isEntry) for (const later of file.dynamicImports) add(later);
  };
  for (const [name, file] of Object.entries(bundle)) {
    if (file.type === 'asset') {
      if (/\/(site|inter-latin-wght|inter-naira)-[^/]+$/.test(name)) files.add(name);
    } else if (file.isEntry || file.moduleIds.some((id) => id.includes('/routes/_public/'))) {
      add(name);
    }
  }
  return [...files].map((name) => `/${name}`).sort();
}

/** A new version makes every phone fetch the pages again, so it changes with their content too. */
export function serviceWorker(source: string, files: string[], pages: Iterable<string>): string {
  const list = JSON.stringify([...files, '/icon-192.png', '/apple-touch-icon.png']);
  const version = createHash('sha256')
    .update([source, list, ...pages].join('\n'))
    .digest('hex');
  return source.replace('__VERSION__', version.slice(0, 12)).replace('__FILES__', list);
}

/**
 * Static files never run the Worker, so they can't have a nonce. This records each page as it
 * is prerendered, then writes a `_headers` file that allows that page's scripts by hash, the
 * sitemap and the service worker.
 */
export function staticFiles() {
  const pages = new Map<string, string>();
  let offline: string[] = [];

  const plugin: Plugin = {
    name: 'oo27:static-files',
    apply: 'build',
    // Start prerenders in a late buildApp hook, so this has to come after it.
    enforce: 'post',
    generateBundle(_options, bundle) {
      if (this.environment.name === 'client') offline = offlineFiles(bundle);
    },
    buildApp: {
      order: 'post',
      async handler(builder) {
        const outDir = builder.environments.client?.config.build.outDir;
        if (!outDir) throw new Error('No client build to write _headers for');
        if (pages.size === 0) throw new Error('No prerendered pages to write _headers for');
        const write = (name: string, text: string) =>
          writeFile(resolve(builder.config.root, outDir, name), text);
        await write('_headers', headersFile(pages));
        await write('sitemap.xml', sitemap(pages.keys(), new Date().toISOString().slice(0, 10)));
        const source = await readFile(resolve(import.meta.dirname, 'service-worker.js'), 'utf8');
        await write('sw.js', serviceWorker(source, offline, pages.values()));
      },
    },
  };

  return {
    plugin,
    onPrerendered: ({ page, html }: { page: { path: string }; html: string }) => {
      pages.set(page.path, html);
    },
  };
}
