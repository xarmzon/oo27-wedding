import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';
import { ErrorPage } from './features/errors/error-page.tsx';
import { getNonce } from './lib/nonce.ts';
import { routeTree } from './routeTree.gen.ts';

/**
 * A public page is already in the right place before its code starts, and the guest may have
 * scrolled since. Letting the router place it again would pull them back to the top. The admin is
 * drawn in the browser, so it still needs that.
 */
function placeOnce() {
  let isFirst = !import.meta.env.SSR;
  return ({ location }: { location: { pathname: string } }) => {
    const isPlaced = isFirst && !location.pathname.startsWith('/admin') && window.scrollY > 0;
    isFirst = false;
    return !isPlaced;
  };
}

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000 } },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: placeOnce(),
    defaultPreload: 'intent',
    // Query decides what is stale, so the router should always ask it.
    defaultPreloadStaleTime: 0,
    // On the server a failed route doesn't fall back to the root's error page. In the browser it does,
    // and a default here would replace the admin's own error page.
    defaultErrorComponent: import.meta.env.SSR ? ErrorPage : undefined,
    ssr: { nonce: getNonce() },
  });

  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
