import { createIsomorphicFn, getGlobalStartContext } from '@tanstack/react-start';

/** The CSP nonce for this request, set by the security headers middleware. */
export const getNonce = createIsomorphicFn()
  .server(() => getGlobalStartContext()?.nonce)
  .client(() => undefined);
