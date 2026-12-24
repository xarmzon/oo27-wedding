import { describe, expect, it } from 'vitest';
import { isPrerendered } from './prerender.ts';
import { headersFile, inlineScriptHashes, sitemap } from './static-files.ts';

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

describe('isPrerendered', () => {
  it('leaves the admin and API out', () => {
    expect(['/', '/invite', '/administer'].every(isPrerendered)).toBe(true);
    expect(['/admin', '/admin/guests', '/api/health'].some(isPrerendered)).toBe(false);
  });
});
