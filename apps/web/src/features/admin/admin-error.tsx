import { Button, buttonVariants } from '@oo27/ui/components/button';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { isRefused } from './is-refused.ts';

export function AdminError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const queries = useQueryErrorResetBoundary();

  if (isRefused(error)) {
    return (
      <Message title="You can’t open the admin">
        <p className="max-w-md text-balance text-muted-foreground">
          It’s only for the couple and their planner. If that’s you, sign in again. To use another
          email address, sign out first.
        </p>
        {/* Cloudflare handles both, so they need a full page load. */}
        <div className="flex justify-center gap-3">
          <a href="/admin" className={buttonVariants()}>
            Sign in
          </a>
          <a href="/cdn-cgi/access/logout" className={buttonVariants({ variant: 'outline' })}>
            Sign out
          </a>
        </div>
      </Message>
    );
  }

  const retry = () => {
    queries.reset();
    router.invalidate();
  };
  return (
    <Message title="The admin didn’t load">
      <p className="max-w-md text-balance text-muted-foreground">
        Check your connection, then try again. Nothing you saved is lost.
      </p>
      <Button className="mx-auto" onClick={retry}>
        Try again
      </Button>
    </Message>
  );
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-svh place-content-center gap-4 p-6 text-center">
      <h1 className="font-bold text-3xl tracking-tight">{title}</h1>
      {children}
    </main>
  );
}
