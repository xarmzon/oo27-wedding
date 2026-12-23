import type { ErrorComponentProps } from '@tanstack/react-router';
import { mainAction, otherAction } from '../site/action.ts';
import { ErrorFrame } from './error-frame.tsx';

export function ErrorPage({ error }: ErrorComponentProps) {
  return (
    <ErrorFrame
      eyebrow="Sorry about that"
      title="This page didn’t load"
      text="Check your connection and try again. If it still doesn’t work, come back in a few minutes."
      error={error}
    >
      {/* A tab left open during an update asks for files that are gone, so load everything again. */}
      <button type="button" onClick={() => window.location.reload()} className={mainAction}>
        Try again
      </button>
      <a href="/" className={otherAction}>
        Go to the front page
      </a>
    </ErrorFrame>
  );
}

export function NotFound() {
  return (
    <ErrorFrame
      eyebrow="Page not found"
      title="We can’t find that page"
      text="The link may be old or have a typing mistake. Everything about our day starts on the front page."
    >
      <a href="/" className={mainAction}>
        Back to our save the date
      </a>
    </ErrorFrame>
  );
}
