import appCss from '@oo27/ui/globals.css?url';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, HeadContent, Scripts } from '@tanstack/react-router';
import { lazy, type ReactNode, Suspense } from 'react';
import { ErrorPage, NotFound } from '@/features/errors/error-page.tsx';
import { SplashScript } from '@/features/splash/splash-script.tsx';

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
      { title: 'Sayo & Kayode' },
      { name: 'theme-color', content: '#4A1A33' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
  }),
  errorComponent: ErrorPage,
  notFoundComponent: NotFound,
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <SplashScript />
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
