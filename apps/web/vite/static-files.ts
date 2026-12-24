import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { siteUrl } from '@oo27/core/site';
import type { Plugin } from 'vite';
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

/**
 * Static files never run the Worker, so they can't have a nonce. This records each page as it
 * is prerendered, then writes a `_headers` file that allows that page's scripts by hash, and the
 * sitemap.
 */
export function staticFiles() {
  const pages = new Map<string, string>();

  const plugin: Plugin = {
    name: 'oo27:static-files',
    apply: 'build',
    // Start prerenders in a late buildApp hook, so this has to come after it.
    enforce: 'post',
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
