import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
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

/**
 * Static files never run the Worker, so they can't have a nonce. This records each page as it
 * is prerendered, then writes a `_headers` file that allows that page's scripts by hash.
 */
export function staticHeaders() {
  const pages = new Map<string, string>();

  const plugin: Plugin = {
    name: 'oo27:static-headers',
    apply: 'build',
    // Start prerenders in a late buildApp hook, so this has to come after it.
    enforce: 'post',
    buildApp: {
      order: 'post',
      async handler(builder) {
        const outDir = builder.environments.client?.config.build.outDir;
        if (!outDir) throw new Error('No client build to write _headers for');
        if (pages.size === 0) throw new Error('No prerendered pages to write _headers for');
        await writeFile(resolve(builder.config.root, outDir, '_headers'), headersFile(pages));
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
