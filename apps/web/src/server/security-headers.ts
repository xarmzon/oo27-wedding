/**
 * Security headers for every response. Prerendered files get them from the generated
 * `_headers` file (vite/static-files.ts), and Worker responses from the middleware.
 */
export const baseHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // The photo booth is the only feature that needs a device permission.
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()',
} as const;

/** Turnstile, which checks that a person sends our forms. */
const turnstile = 'https://challenges.cloudflare.com';

/** `scriptSources` are the nonce or hashes that allow this page's own inline scripts. */
export function contentSecurityPolicy(scriptSources: readonly string[]): string {
  return [
    "default-src 'self'",
    ["script-src 'self'", turnstile, ...scriptSources].join(' '),
    // React and the shadcn components set inline style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${turnstile}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
