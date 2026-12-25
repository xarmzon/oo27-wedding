import { describe, expect, it } from 'vitest';
import { isPrerendered } from './prerender.ts';
import {
  headersFile,
  inlineScriptHashes,
  offlineFiles,
  serviceWorker,
  sitemap,
} from './static-files.ts';

describe('inlineScriptHashes', () => {
  it('hashes inline scripts and skips external ones', () => {
    const html = '<script nonce="x">alert(1)</script><script src="/a.js"></script>';
    // echo -n 'alert(1)' | openssl dgst -sha256 -binary | base64
    expect(inlineScriptHashes(html)).toEqual([
      "'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='",
    ]);
  });
});

describe('headersFile', () => {
  const file = headersFile(new Map([['/', '<script>alert(1)</script>']]));

  it('never allows unsafe inline scripts', () => {
    const scriptSrc = file.match(/script-src [^;]+/)?.[0];
    expect(scriptSrc).toContain("'sha256-");
    expect(scriptSrc).not.toContain('unsafe-inline');
  });

  it('sets the base headers on every path', () => {
    expect(file).toMatch(/^\/\*\n {2}Strict-Transport-Security: /);
  });
});

describe('sitemap', () => {
  it('has the full address of each page', () => {
    const [first, second] = [
      ...sitemap(['/', '/invite'], '2026-12-24').matchAll(/<loc>(.+?)<\/loc>/g),
    ].map(([, address]) => new URL(address ?? '').pathname);
    expect([first, second]).toEqual(['/', '/invite']);
  });
});

describe('offlineFiles', () => {
  type Bundle = Parameters<typeof offlineFiles>[0];
  const chunk = (
    moduleIds: string[],
    imports: string[],
    dynamicImports: string[],
    isEntry = false,
  ) =>
    ({ type: 'chunk', moduleIds, imports, dynamicImports, isEntry }) as unknown as Bundle[string];
  const asset = { type: 'asset' } as Bundle[string];

  it('has the code of the public pages, also what loads later, and nothing of the admin', () => {
    const files = offlineFiles({
      'assets/index.js': chunk(
        [],
        ['assets/react.js'],
        ['assets/home.js', 'assets/admin.js'],
        true,
      ),
      'assets/react.js': chunk([], [], []),
      'assets/home.js': chunk(['/src/routes/_public/index.tsx?tsr-split'], [], ['assets/form.js']),
      'assets/form.js': chunk([], ['assets/field.js'], ['assets/home.js']),
      'assets/field.js': chunk([], [], []),
      'assets/admin.js': chunk(['/src/routes/admin/route.tsx'], [], []),
      'assets/site-x1.css': asset,
      'assets/admin-x1.css': asset,
    });
    expect(files).toEqual([
      '/assets/field.js',
      '/assets/form.js',
      '/assets/home.js',
      '/assets/index.js',
      '/assets/react.js',
      '/assets/site-x1.css',
    ]);
  });
});

describe('serviceWorker', () => {
  const source = "const VERSION = '__VERSION__'; const FILES = __FILES__;";

  it('is a new version when a page changes, and only then', () => {
    const first = serviceWorker(source, ['/assets/a.js'], ['<p>Hello</p>']);
    expect(first).toContain('"/assets/a.js"');
    expect(first).not.toContain('__');
    expect(serviceWorker(source, ['/assets/a.js'], ['<p>Hello</p>'])).toBe(first);
    expect(serviceWorker(source, ['/assets/a.js'], ['<p>Bye</p>'])).not.toBe(first);
  });
});

describe('isPrerendered', () => {
  it('leaves the admin and API out', () => {
    expect(['/', '/invite', '/administer'].every(isPrerendered)).toBe(true);
    expect(['/admin', '/admin/guests', '/api/health'].some(isPrerendered)).toBe(false);
  });
});
