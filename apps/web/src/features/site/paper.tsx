import paper from '@design/paper-tile.jpg?w=900&format=webp&quality=70';
import type { ReactNode } from 'react';

type Props = { id: string; className: string; children: ReactNode };

/** A section on the painted paper. */
export const Paper = ({ id, className, children }: Props) => (
  <section
    id={id}
    className={`relative bg-[size:450px] bg-background ${className}`}
    style={{ backgroundImage: `url(${paper})` }}
  >
    {children}
  </section>
);
