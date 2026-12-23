import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';
import { ErrorFrame } from '../errors/error-frame.tsx';
import { mainAction, otherAction } from '../site/action.ts';
import { isRefused } from './is-refused.ts';

export function AdminError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const queries = useQueryErrorResetBoundary();

  if (isRefused(error)) {
    return (
      <ErrorFrame
        eyebrow="Private"
        title="You can’t open the admin"
        text="It’s only for the couple and their planner. If that’s you, sign in again. To use another email address, sign out first."
      >
        {/* Cloudflare handles both, so they need a full page load. */}
        <a href="/admin" className={mainAction}>
          Sign in
        </a>
        <a href="/cdn-cgi/access/logout" className={otherAction}>
          Sign out
        </a>
      </ErrorFrame>
    );
  }

  const retry = () => {
    queries.reset();
    router.invalidate();
  };
  return (
    <ErrorFrame
      eyebrow="Sorry about that"
      title="The admin didn’t load"
      text="Check your connection, then try again. Nothing you saved is lost."
      error={error}
    >
      <button type="button" onClick={retry} className={mainAction}>
        Try again
      </button>
      <a href="/admin" className={otherAction}>
        Go to the dashboard
      </a>
    </ErrorFrame>
  );
}
