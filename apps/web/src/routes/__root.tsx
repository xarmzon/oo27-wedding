import appCss from '@oo27/ui/globals.css?url';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, HeadContent, Link, Scripts } from '@tanstack/react-router';
import { lazy, type ReactNode, Suspense } from 'react';

const QueryDevtools = import.meta.env.DEV
  ? lazy(async () => {
      const { ReactQueryDevtools } = await import('@tanstack/react-query-devtools');
      return { default: ReactQueryDevtools };
    })
  : null;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#4A1A33' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    ],
  }),
  notFoundComponent: NotFound,
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        {QueryDevtools && (
          <Suspense>
            <div className="fixed bottom-20 left-3 z-50 hidden md:block">
              <QueryDevtools buttonPosition="relative" />
            </div>
          </Suspense>
        )}
        <Scripts />
      </body>
    </html>
  );
}

function NotFound() {
  return (
    <main className="grid min-h-svh place-content-center gap-4 p-6 text-center">
      <h1 className="font-bold text-3xl tracking-tight">We can’t find that page</h1>
      <Link to="/" className="inline-flex min-h-11 items-center justify-center underline">
        Back to our save the date
      </Link>
    </main>
  );
}
