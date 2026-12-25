import type { ReactNode } from 'react';

type Props = { title: string; text?: string; className?: string; children: ReactNode };

/** Tapping what is inside opens its photo full screen. `viewer.tsx` reads the rest from the page. */
export const Zoom = ({ title, text, className = '', children }: Props) => (
  <button
    type="button"
    aria-haspopup="dialog"
    data-zoom={title}
    data-text={text}
    className={`cursor-zoom-in outline-none focus-visible:ring-3 focus-visible:ring-ring ${className}`}
  >
    {children}
  </button>
);
