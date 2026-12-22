import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start';
import { baseHeaders, contentSecurityPolicy } from './server/security-headers.ts';

const securityHeaders = createMiddleware().server(async ({ next, request }) => {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const result = await next({ context: { nonce } });
  const { headers } = result.response;

  for (const [name, value] of Object.entries(baseHeaders)) headers.set(name, value);
  // Vite's dev server injects inline scripts of its own, so the policy applies to builds only.
  if (import.meta.env.PROD) {
    headers.set('Content-Security-Policy', contentSecurityPolicy([`'nonce-${nonce}'`]));
  }
  if (/^\/(admin|api)(\/|$)/.test(new URL(request.url).pathname)) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return result;
});

const csrf = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' });

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeaders, csrf],
}));
