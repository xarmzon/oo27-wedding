import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';
import { ErrorPage } from './features/errors/error-page.tsx';
import { getNonce } from './lib/nonce.ts';
import { routeTree } from './routeTree.gen.ts';

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000 } },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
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
