import { Button, buttonVariants } from '@oo27/ui/components/button';
import { cn } from '@oo27/ui/lib/utils';
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import type { ReactNode } from 'react';

/** requireAdmin answers 403, which arrives as the response itself or as its text in an Error. */
function isRefused(error: unknown): boolean {
  if (error instanceof Response) return error.status === 403;
  return error instanceof Error && error.message === 'Forbidden';
}

export function AdminError({ error }: ErrorComponentProps) {
  const router = useRouter();

  if (isRefused(error)) {
    return (
      <Message title="You can’t open the admin">
        <p className="max-w-md text-balance text-muted-foreground">
          It’s only for the couple and their planner. If that’s you, sign in again. To use another
          email address, sign out first.
        </p>
        {/* Cloudflare handles both, so they need a full page load. */}
        <div className="flex justify-center gap-3">
          <a href="/admin" className={cn(buttonVariants(), 'h-11 px-5')}>
            Sign in
          </a>
          <a
            href="/cdn-cgi/access/logout"
            className={cn(buttonVariants({ variant: 'outline' }), 'h-11 px-5')}
          >
            Sign out
          </a>
        </div>
      </Message>
    );
  }

  return (
    <Message title="The admin didn’t load">
      <p className="max-w-md text-balance text-muted-foreground">
        Check your connection, then try again. Nothing you saved is lost.
      </p>
      <Button className="mx-auto h-11 px-5" onClick={() => router.invalidate()}>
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
